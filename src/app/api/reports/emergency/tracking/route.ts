import { NextResponse } from "next/server";
import { verifySurvivorAccess } from "@/lib/access-guard";
import { prisma } from "@/lib/prisma";
import { createTrackingToken } from "@/lib/tracking-token";
import {
  EMERGENCY_STATUS_LABELS,
  logLocationAccessOnce,
  purgeExpiredTrackingLocations,
  trackingSessionExpired,
} from "@/lib/emergency";
import { serializeEmergencyResponse } from "@/lib/emergency-serialize";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const access = await verifySurvivorAccess(body?.reference, body?.code);
    if (!access.ok) {
      const status = access.reason === "rate_limited" ? 429 : 404;
      return NextResponse.json(
        { ok: false, message: status === 429 ? "Too many attempts. Please wait and try again." : "Not found." },
        { status },
      );
    }

    // Opportunistic retention enforcement, no background worker required.
    await purgeExpiredTrackingLocations();

    const responses = await prisma.emergencyResponse.findMany({
      where: { reportId: access.report.id },
      include: {
        institution: true,
        referral: true,
        report: { select: { reference: true, locationText: true } },
        statusHistory: { orderBy: { createdAt: "asc" } },
        assignments: { include: { staff: { select: { id: true, name: true, role: true } } } },
        trackingSession: { include: { locations: true } },
      },
      orderBy: { createdAt: "asc" },
    });

    const serialized = [];
    for (const response of responses) {
      const session = response.trackingSession;
      if (session) {
        await logLocationAccessOnce(session.id, "SURVIVOR", access.report.id, "VIEW_OWN_TRACKING");
      }
      const canShare = ["RECEIVED", "ASSIGNED", "EN_ROUTE"].includes(response.status);
      const token =
        session &&
        canShare &&
        !session.survivorSharingStoppedAt &&
        !session.responderSharingStoppedAt &&
        !trackingSessionExpired(session.expiresAt)
          ? createTrackingToken(session.id, access.report.id, session.expiresAt)
          : null;
      serialized.push({
        ...serializeEmergencyResponse(
          response,
          { includeSurvivorLocation: true, includeResponderLocation: true },
          EMERGENCY_STATUS_LABELS[response.status],
        ),
        locationText: response.report.locationText,
        trackingToken: token,
        canStartTracking:
          canShare &&
          (!session ||
            trackingSessionExpired(session.expiresAt) ||
            Boolean(session.survivorSharingStoppedAt) ||
            Boolean(session.responderSharingStoppedAt)),
      });
    }

    return NextResponse.json({
      ok: true,
      reference: access.report.reference,
      isUrgent: access.report.isUrgent,
      responses: serialized,
    });
  } catch (err) {
    console.error("POST /api/reports/emergency/tracking error", err);
    return NextResponse.json({ ok: false, message: "Could not load emergency tracking." }, { status: 500 });
  }
}
