import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getStaffSession } from "@/lib/staff-auth";
import {
  enforceTrackingLifecycle,
  isTerminalTrackingStatus,
  serializeTrackingSession,
} from "@/lib/tracking";

const supporterActionSchema = z.object({
  referralId: z.string().trim().min(1),
  action: z.enum(["status", "accept", "update", "set_status", "stop"]),
  lat: z.number().finite().min(-90).max(90).optional(),
  lng: z.number().finite().min(-180).max(180).optional(),
  accuracy: z.number().finite().min(0).max(100000).optional(),
  nextStatus: z.enum(["SUPPORTER_ACCEPTED", "ON_THE_WAY", "ARRIVED"]).optional(),
});

/**
 * Supporter (assigned staff) live-tracking endpoint.
 * Verifies staff session, institution ownership, and assigned supporter identity on every request.
 */
export async function POST(req: Request) {
  try {
    const auth = await getStaffSession();
    if (!auth) {
      return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
    }

    const body = await req.json();
    const parsed = supporterActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
    }

    const { referralId, action, lat, lng, accuracy, nextStatus } = parsed.data;
    const referral = await prisma.referral.findUnique({
      where: { id: referralId },
      include: { report: true },
    });

    if (!referral || referral.institutionId !== auth.user.institutionId) {
      return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
    }

    // Only the assigned supporter (or assigning on accept if unassigned) can access the session
    if (referral.assignedStaffId && referral.assignedStaffId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, message: "Forbidden: another supporter is assigned to this case." },
        { status: 403 }
      );
    }

    let session = await prisma.trackingSession.findUnique({
      where: { reportId: referral.reportId },
    });

    if (session) {
      session = await enforceTrackingLifecycle(session);
      if (session.supporterId && session.supporterId !== auth.user.id) {
        return NextResponse.json(
          { ok: false, message: "Forbidden: another supporter is assigned to this session." },
          { status: 403 }
        );
      }
    }

    if (action === "status") {
      return NextResponse.json({
        ok: true,
        session: session ? serializeTrackingSession(session) : null,
      });
    }

    if (!session) {
      return NextResponse.json(
        { ok: false, message: "The reporter has not enabled live location sharing yet." },
        { status: 404 }
      );
    }

    if (action === "stop") {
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

    if (isTerminalTrackingStatus(session.status)) {
      return NextResponse.json(
        { ok: false, message: "Tracking session has already ended.", session: serializeTrackingSession(session) },
        { status: 409 }
      );
    }

    const now = new Date();

    if (action === "accept") {
      const updated = await prisma.$transaction(async (tx) => {
        if (!referral.assignedStaffId) {
          await tx.referral.update({
            where: { id: referral.id },
            data: {
              assignedStaffId: auth.user.id,
              assignedAt: now,
              ...(referral.status === "PENDING_DELIVERY" || referral.status === "DELIVERED"
                ? { status: "ACKNOWLEDGED", acknowledgedAt: now, acknowledgedById: auth.user.id }
                : {}),
            },
          });
        }
        return tx.trackingSession.update({
          where: { id: session.id },
          data: {
            supporterId: auth.user.id,
            status: session.status === "WAITING" ? "SUPPORTER_ACCEPTED" : session.status,
            ...(lat !== undefined && lng !== undefined
              ? {
                  supporterLat: lat,
                  supporterLng: lng,
                  supporterAccuracy: accuracy ?? null,
                  supporterUpdatedAt: now,
                }
              : {}),
          },
        });
      });

      return NextResponse.json({ ok: true, session: serializeTrackingSession(updated) });
    }

    // Must be assigned supporter for update / set_status
    if (session.supporterId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, message: "Accept the tracking session first." },
        { status: 403 }
      );
    }

    if (action === "set_status") {
      if (!nextStatus) {
        return NextResponse.json({ ok: false, message: "nextStatus required." }, { status: 400 });
      }
      if (nextStatus === "ARRIVED") {
        // Automatically stop and delete positions on arrival
        const arrived = await prisma.trackingSession.update({
          where: { id: session.id },
          data: {
            status: "ARRIVED",
            endedAt: now,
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
        return NextResponse.json({ ok: true, session: serializeTrackingSession(arrived) });
      }

      const updated = await prisma.trackingSession.update({
        where: { id: session.id },
        data: { status: nextStatus },
      });
      return NextResponse.json({ ok: true, session: serializeTrackingSession(updated) });
    }

    // action === "update"
    const updated = await prisma.trackingSession.update({
      where: { id: session.id },
      data: {
        ...(lat !== undefined && lng !== undefined
          ? {
              supporterLat: lat,
              supporterLng: lng,
              supporterAccuracy: accuracy ?? null,
              supporterUpdatedAt: now,
            }
          : {}),
      },
    });

    return NextResponse.json({ ok: true, session: serializeTrackingSession(updated) });
  } catch (err) {
    console.error("POST /api/tracking/supporter error", err);
    return NextResponse.json({ ok: false, message: "Could not process supporter tracking." }, { status: 500 });
  }
}
