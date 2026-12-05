import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staff-auth";
import { prisma } from "@/lib/prisma";
import { encryptCoords } from "@/lib/location-crypto";
import {
  emitEmergencyEvent,
  logLocationAccessOnce,
  notifySurvivor,
  trackingSessionExpired,
} from "@/lib/emergency";

const MIN_INTERVAL_MS = 1200;
const lastUpdateBySession = new Map<string, number>();

function numberOrNull(value: unknown, min: number, max: number): number | null {
  const num = Number(value);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return num;
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getStaffSession();
    if (!session) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });

    const response = await prisma.emergencyResponse.findUnique({
      where: { id: params.id },
      include: {
        assignments: { select: { staffId: true, status: true } },
        trackingSession: {
          select: {
            id: true,
            survivorConsentAt: true,
            survivorSharingStoppedAt: true,
            responderSharingStartedAt: true,
            responderSharingStoppedAt: true,
            expiresAt: true,
          },
        },
      },
    });
    if (!response || response.institutionId !== session.user.institutionId) {
      return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
    }

    const accepted = response.assignments.find((assignment) => assignment.status === "ACCEPTED");
    if (accepted?.staffId !== session.user.id) {
      return NextResponse.json(
        { ok: false, message: "Only the assigned responder can share this location." },
        { status: 403 },
      );
    }

    const tracking = response.trackingSession;
    if (!tracking) {
      return NextResponse.json({ ok: false, message: "The survivor has not enabled location tracking." }, { status: 409 });
    }

    const body = await req.json();
    if (body?.action === "stop") {
      const stoppedAt = new Date();
      await prisma.$transaction(async (tx) => {
        await tx.trackingSession.update({
          where: { id: tracking.id },
          data: {
            survivorSharingStoppedAt: stoppedAt,
            responderSharingStoppedAt: stoppedAt,
            survivorStopReason: "Assigned responder stopped sharing",
          },
        });
        await tx.trackingLocation.deleteMany({ where: { sessionId: tracking.id } });
        await tx.locationAccessLog.create({
          data: {
            sessionId: tracking.id,
            actorType: "STAFF",
            action: "SHARING_STOPPED",
            details: "Assigned responder ended live location sharing.",
          },
        });
        await tx.auditLog.create({
          data: {
            reportId: response.reportId,
            actorType: "STAFF",
            actorId: session.user.id,
            action: "LOCATION_SHARING_STOPPED",
            details: `response=${response.id};actor=assigned_responder`,
          },
        });
      });
      await notifySurvivor(response.reportId, response.referralId, {
        type: "RESPONDER_LOCATION_STOPPED",
        title: "Live location sharing stopped",
        body: "Your responder stopped live location sharing. Shared location points have been deleted.",
      });
      emitEmergencyEvent(
        { sessionId: tracking.id },
        "tracking:stopped",
        { sessionId: tracking.id, stoppedAt: stoppedAt.toISOString() },
      );
      return NextResponse.json({ ok: true, stoppedAt: stoppedAt.toISOString() });
    }

    if (!tracking.survivorConsentAt || tracking.survivorSharingStoppedAt || tracking.responderSharingStoppedAt) {
      return NextResponse.json({ ok: false, message: "The tracking session is not active." }, { status: 409 });
    }
    if (response.status === "ARRIVED" || response.status === "IN_PROGRESS" || response.status === "CLOSED" || response.status === "CANCELLED") {
      return NextResponse.json({ ok: false, message: "Live location sharing has ended for this response." }, { status: 409 });
    }
    if (trackingSessionExpired(tracking.expiresAt)) {
      return NextResponse.json({ ok: false, message: "The tracking session has expired." }, { status: 410 });
    }

    const lat = numberOrNull(body?.lat, -90, 90);
    const lng = numberOrNull(body?.lng, -180, 180);
    if (lat === null || lng === null) {
      return NextResponse.json({ ok: false, message: "Valid coordinates are required." }, { status: 400 });
    }

    const now = Date.now();
    const previous = lastUpdateBySession.get(tracking.id) ?? 0;
    if (now - previous < MIN_INTERVAL_MS) {
      return NextResponse.json({ ok: true, throttled: true });
    }
    lastUpdateBySession.set(tracking.id, now);

    const accuracy = numberOrNull(body?.accuracy, 0, 100000);
    const heading = numberOrNull(body?.heading, 0, 360);
    const speed = numberOrNull(body?.speed, 0, 1000);
    const capturedAtRaw = body?.capturedAt ? new Date(String(body.capturedAt)) : new Date();
    const capturedAt = Number.isNaN(capturedAtRaw.getTime()) ? new Date() : capturedAtRaw;
    const receivedAt = new Date();
    const encryptedPayload = encryptCoords({ lat, lng });

    await prisma.$transaction(async (tx) => {
      await tx.trackingLocation.upsert({
        where: { sessionId_party: { sessionId: tracking.id, party: "RESPONDER" } },
        create: {
          sessionId: tracking.id,
          party: "RESPONDER",
          encryptedPayload,
          accuracy,
          heading,
          speed,
          capturedAt,
          receivedAt,
        },
        update: { encryptedPayload, accuracy, heading, speed, capturedAt, receivedAt },
      });
      await tx.trackingSession.update({
        where: { id: tracking.id },
        data: {
          lastResponderAt: receivedAt,
          responderSharingStartedAt: tracking.responderSharingStartedAt ?? receivedAt,
        },
      });
    });

    await logLocationAccessOnce(tracking.id, "STAFF", session.user.id, "RESPONDER_LOCATION_UPDATED");

    emitEmergencyEvent(
      { sessionId: tracking.id },
      "location:updated",
      {
        sessionId: tracking.id,
        party: "RESPONDER",
        lat,
        lng,
        accuracy,
        heading,
        speed,
        capturedAt: capturedAt.toISOString(),
        receivedAt: receivedAt.toISOString(),
      },
    );

    return NextResponse.json({ ok: true, receivedAt: receivedAt.toISOString() });
  } catch (err) {
    console.error("POST /api/staff/emergency/[id]/location error", err);
    return NextResponse.json({ ok: false, message: "Could not update responder location." }, { status: 500 });
  }
}
