import { prisma } from "./prisma";
import type { TrackingSession, TrackingStatus } from "@prisma/client";

export const TRACKING_DURATION_MS = 60 * 60 * 1000; // 1 hour

export const TERMINAL_TRACKING_STATUSES: TrackingStatus[] = ["ARRIVED", "STOPPED", "EXPIRED"];

export function isTerminalTrackingStatus(status: TrackingStatus): boolean {
  return TERMINAL_TRACKING_STATUSES.includes(status);
}

/**
 * Enforces 1-hour expiry, case-closure auto-stop, and deletes stored positions
 * whenever a tracking session ends (ARRIVED, STOPPED, EXPIRED, or closed case).
 */
export async function enforceTrackingLifecycle(session: TrackingSession): Promise<TrackingSession> {
  const now = new Date();
  let nextStatus: TrackingStatus = session.status;
  let shouldStopAndClear = isTerminalTrackingStatus(session.status);

  if (!shouldStopAndClear && session.expiresAt <= now) {
    nextStatus = "EXPIRED";
    shouldStopAndClear = true;
  }

  if (!shouldStopAndClear) {
    const closedReferral = await prisma.referral.findFirst({
      where: {
        reportId: session.reportId,
        OR: [{ status: "CLOSED" }, { conversationStatus: "CLOSED" }],
      },
      select: { id: true },
    });
    if (closedReferral) {
      nextStatus = "STOPPED";
      shouldStopAndClear = true;
    }
  }

  const hasCoordinates =
    session.reporterLat !== null ||
    session.reporterLng !== null ||
    session.supporterLat !== null ||
    session.supporterLng !== null ||
    session.reporterLandmark !== "";

  if (shouldStopAndClear && (nextStatus !== session.status || !session.endedAt || hasCoordinates)) {
    return prisma.trackingSession.update({
      where: { id: session.id },
      data: {
        status: nextStatus,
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
  }

  return session;
}

export function serializeTrackingSession(session: TrackingSession) {
  return {
    id: session.id,
    status: session.status,
    supporterAssigned: Boolean(session.supporterId),
    startedAt: session.startedAt.toISOString(),
    endedAt: session.endedAt ? session.endedAt.toISOString() : null,
    expiresAt: session.expiresAt.toISOString(),
    reporter: {
      lat: session.reporterLat,
      lng: session.reporterLng,
      accuracy: session.reporterAccuracy,
      updatedAt: session.reporterUpdatedAt ? session.reporterUpdatedAt.toISOString() : null,
      landmark: session.reporterLandmark || "",
    },
    supporter: {
      lat: session.supporterLat,
      lng: session.supporterLng,
      accuracy: session.supporterAccuracy,
      updatedAt: session.supporterUpdatedAt ? session.supporterUpdatedAt.toISOString() : null,
    },
  };
}
