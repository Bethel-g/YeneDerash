import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifySurvivorAccess } from "@/lib/access-guard";
import {
  enforceTrackingLifecycle,
  isTerminalTrackingStatus,
  serializeTrackingSession,
  TRACKING_DURATION_MS,
} from "@/lib/tracking";

const reporterActionSchema = z.object({
  reference: z.string().trim().min(1),
  code: z.string().trim().min(1),
  action: z.enum(["status", "start", "update", "stop"]),
  lat: z.number().finite().min(-90).max(90).optional(),
  lng: z.number().finite().min(-180).max(180).optional(),
  accuracy: z.number().finite().min(0).max(100000).optional(),
  landmark: z.string().trim().max(300).optional(),
});

/**
 * Reporter live-tracking endpoint.
 * All requests require valid reference + verification code in POST JSON body (never in URL).
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = reporterActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
    }

    const { reference, code, action, lat, lng, accuracy, landmark } = parsed.data;
    const access = await verifySurvivorAccess(reference, code);
    if (!access.ok) {
      const status = access.reason === "rate_limited" ? 429 : 403;
      return NextResponse.json({ ok: false, message: "Unauthorized." }, { status });
    }

    const report = access.report;
    let session = await prisma.trackingSession.findUnique({
      where: { reportId: report.id },
    });

    if (session) {
      session = await enforceTrackingLifecycle(session);
    }

    if (action === "status") {
      return NextResponse.json({
        ok: true,
        session: session ? serializeTrackingSession(session) : null,
      });
    }

    if (action === "stop") {
      if (!session) {
        return NextResponse.json({ ok: true, session: null });
      }
      const now = new Date();
      const stopped = await prisma.trackingSession.update({
        where: { id: session.id },
        data: {
          status: "STOPPED",
          endedAt: session.endedAt ?? now,
          reporterLat: null,
          reporterLng: null,
          reporterAccuracy: null,
          reporterUpdatedAt: null,
          reporterLandmark: "",
          supporterLat: null,
          supporterLng: null,
          supporterAccuracy: null,
          supporterUpdatedAt: null,
        },
      });
      return NextResponse.json({ ok: true, session: serializeTrackingSession(stopped) });
    }

    if (action === "start") {
      const hasClosedReferral = report.referrals.some(
        (r) => r.status === "CLOSED" || r.conversationStatus === "CLOSED"
      );
      if (hasClosedReferral) {
        return NextResponse.json(
          { ok: false, message: "Case is closed; live location sharing is unavailable." },
          { status: 409 }
        );
      }

      const now = new Date();
      const expiresAt = new Date(now.getTime() + TRACKING_DURATION_MS);

      if (!session || isTerminalTrackingStatus(session.status)) {
        session = await prisma.trackingSession.upsert({
          where: { reportId: report.id },
          create: {
            reportId: report.id,
            status: "WAITING",
            startedAt: now,
            expiresAt,
            ...(lat !== undefined && lng !== undefined
              ? {
                  reporterLat: lat,
                  reporterLng: lng,
                  reporterAccuracy: accuracy ?? null,
                  reporterUpdatedAt: now,
                }
              : {}),
            ...(landmark ? { reporterLandmark: landmark } : {}),
          },
          update: {
            supporterId: null,
            status: "WAITING",
            startedAt: now,
            endedAt: null,
            expiresAt,
            reporterLat: lat ?? null,
            reporterLng: lng ?? null,
            reporterAccuracy: accuracy ?? null,
            reporterUpdatedAt: lat !== undefined && lng !== undefined ? now : null,
            reporterLandmark: landmark ?? "",
            supporterLat: null,
            supporterLng: null,
            supporterAccuracy: null,
            supporterUpdatedAt: null,
          },
        });
      }

      return NextResponse.json({ ok: true, session: serializeTrackingSession(session) });
    }

    // action === "update"
    if (!session || isTerminalTrackingStatus(session.status)) {
      return NextResponse.json(
        {
          ok: false,
          message: "No active tracking session.",
          session: session ? serializeTrackingSession(session) : null,
        },
        { status: 409 }
      );
    }

    const now = new Date();
    const updated = await prisma.trackingSession.update({
      where: { id: session.id },
      data: {
        ...(lat !== undefined && lng !== undefined
          ? {
              reporterLat: lat,
              reporterLng: lng,
              reporterAccuracy: accuracy ?? null,
              reporterUpdatedAt: now,
            }
          : {}),
        ...(landmark !== undefined ? { reporterLandmark: landmark } : {}),
      },
    });

    return NextResponse.json({ ok: true, session: serializeTrackingSession(updated) });
  } catch (err) {
    console.error("POST /api/tracking/reporter error", err);
    return NextResponse.json({ ok: false, message: "Could not process tracking request." }, { status: 500 });
  }
}
