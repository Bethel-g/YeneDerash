import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { encryptCoords } from "@/lib/location-crypto";
import { readTrackingToken } from "@/lib/tracking-token";
import {
  emitEmergencyEvent,
  logLocationAccessOnce,
  purgeExpiredTrackingLocations,
  trackingSessionExpired,
} from "@/lib/emergency";

const MIN_INTERVAL_MS = 1200;
const lastUpdateBySession = new Map<string, number>();

function numberOrNull(value: unknown, min: number, max: number): number | null {
  const num = Number(value);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return num;
}

export async function POST(req: Request) {
  try {
    await purgeExpiredTrackingLocations();
    const token = req.headers.get("x-tracking-token") || "";
    const payload = readTrackingToken(token);
    if (!payload) {
      return NextResponse.json({ ok: false, message: "Tracking session expired or invalid." }, { status: 401 });
    }

    const body = await req.json();
    const lat = numberOrNull(body?.lat, -90, 90);
    const lng = numberOrNull(body?.lng, -180, 180);
    if (lat === null || lng === null) {
      return NextResponse.json({ ok: false, message: "Valid coordinates are required." }, { status: 400 });
    }

    const session = await prisma.trackingSession.findUnique({
      where: { id: payload.sid },
      include: { response: { select: { institutionId: true, id: true, status: true } } },
    });
    if (!session || session.reportId !== payload.rid) {
      return NextResponse.json({ ok: false, message: "Tracking session not found." }, { status: 404 });
    }
    if (!session.survivorConsentAt) {
      return NextResponse.json({ ok: false, message: "Location sharing has not been consented to." }, { status: 403 });
    }
    if (session.survivorSharingStoppedAt) {
      return NextResponse.json({ ok: false, message: "Location sharing has been stopped." }, { status: 409 });
    }
    if (session.responderSharingStoppedAt) {
      return NextResponse.json({ ok: false, message: "Location sharing has been stopped." }, { status: 409 });
    }
    if (["ARRIVED", "IN_PROGRESS", "CLOSED", "CANCELLED"].includes(session.response.status)) {
      return NextResponse.json({ ok: false, message: "Live location sharing has ended for this response." }, { status: 409 });
    }
    if (trackingSessionExpired(session.expiresAt)) {
      return NextResponse.json({ ok: false, message: "Location sharing session has expired." }, { status: 410 });
    }

    const now = Date.now();
    const previous = lastUpdateBySession.get(session.id) ?? 0;
    if (now - previous < MIN_INTERVAL_MS) {
      return NextResponse.json({ ok: true, throttled: true, receivedAt: new Date(previous).toISOString() });
    }
    lastUpdateBySession.set(session.id, now);

    const accuracy = numberOrNull(body?.accuracy, 0, 100000);
    const heading = numberOrNull(body?.heading, 0, 360);
    const speed = numberOrNull(body?.speed, 0, 1000);
    const capturedAtRaw = body?.capturedAt ? new Date(String(body.capturedAt)) : new Date();
    const capturedAt = Number.isNaN(capturedAtRaw.getTime()) ? new Date() : capturedAtRaw;

    const encryptedPayload = encryptCoords({ lat, lng });
    const receivedAt = new Date();

    await prisma.$transaction(async (tx) => {
      await tx.trackingLocation.upsert({
        where: { sessionId_party: { sessionId: session.id, party: "SURVIVOR" } },
        create: {
          sessionId: session.id,
          party: "SURVIVOR",
          encryptedPayload,
          accuracy,
          heading,
          speed,
          capturedAt,
          receivedAt,
        },
        update: {
          encryptedPayload,
          accuracy,
          heading,
          speed,
          capturedAt,
          receivedAt,
        },
      });
      await tx.trackingSession.update({
        where: { id: session.id },
        data: { lastSurvivorAt: receivedAt },
      });
    });

    await logLocationAccessOnce(session.id, "SURVIVOR", session.reportId, "LOCATION_UPDATED", "source=survivor");

    emitEmergencyEvent({ sessionId: session.id }, "location:updated", {
      sessionId: session.id,
      party: "SURVIVOR",
      lat,
      lng,
      accuracy,
      heading,
      speed,
      capturedAt: capturedAt.toISOString(),
      receivedAt: receivedAt.toISOString(),
    });

    return NextResponse.json({ ok: true, receivedAt: receivedAt.toISOString() });
  } catch (err) {
    console.error("POST /api/reports/emergency/location error", err);
    return NextResponse.json({ ok: false, message: "Could not update location." }, { status: 500 });
  }
}
