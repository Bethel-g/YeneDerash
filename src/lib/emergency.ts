import type {
  EmergencyAssignmentStatus,
  EmergencyResponseStatus,
  StaffRole,
  TrackingDestinationType,
} from "@prisma/client";
import { prisma } from "./prisma";

export const EMERGENCY_STATUS_LABELS: Record<EmergencyResponseStatus, string> = {
  RECEIVED: "Emergency received",
  ASSIGNED: "Responder assigned",
  EN_ROUTE: "Responder on the way",
  ARRIVED: "Responder arrived",
  IN_PROGRESS: "Assistance in progress",
  CLOSED: "Case closed",
  CANCELLED: "Case cancelled",
};

export const EMERGENCY_STATUS_ORDER: EmergencyResponseStatus[] = [
  "RECEIVED",
  "ASSIGNED",
  "EN_ROUTE",
  "ARRIVED",
  "IN_PROGRESS",
  "CLOSED",
];

export const ACTIVE_EMERGENCY_STATUSES: EmergencyResponseStatus[] = [
  "RECEIVED",
  "ASSIGNED",
  "EN_ROUTE",
  "ARRIVED",
  "IN_PROGRESS",
];

export const DESTINATION_LABELS: Record<TrackingDestinationType, string> = {
  SURVIVOR_LOCATION: "Responder comes to the survivor",
  SAFE_STATION: "Traveling to the assigned station",
  OTHER_SAFE_PLACE: "Traveling to another safe place",
};

const ALLOWED_TRANSITIONS: Record<EmergencyResponseStatus, EmergencyResponseStatus[]> = {
  RECEIVED: ["ASSIGNED", "CANCELLED", "CLOSED"],
  ASSIGNED: ["EN_ROUTE", "ARRIVED", "CLOSED", "CANCELLED"],
  EN_ROUTE: ["ARRIVED", "CLOSED", "CANCELLED"],
  ARRIVED: ["IN_PROGRESS", "CLOSED"],
  IN_PROGRESS: ["CLOSED"],
  CLOSED: [],
  CANCELLED: [],
};

export function canTransitionStatus(
  from: EmergencyResponseStatus,
  to: EmergencyResponseStatus,
): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function parseEmergencyStatus(value: unknown): EmergencyResponseStatus | null {
  const status = String(value || "").toUpperCase() as EmergencyResponseStatus;
  return status in EMERGENCY_STATUS_LABELS ? status : null;
}

export function isTerminalEmergencyStatus(status: EmergencyResponseStatus): boolean {
  return status === "CLOSED" || status === "CANCELLED";
}

export function statusRank(status: EmergencyResponseStatus): number {
  const index = EMERGENCY_STATUS_ORDER.indexOf(status);
  return index === -1 ? 0 : index;
}

export function isAssignmentActive(status: EmergencyAssignmentStatus): boolean {
  return status === "ACCEPTED";
}

export function canViewLiveSurvivorLocation(
  user: { id: string; role: StaffRole; institutionId: string },
  response: { institutionId: string },
  acceptedStaffId: string | null,
): boolean {
  if (user.institutionId !== response.institutionId) return false;
  return Boolean(acceptedStaffId && acceptedStaffId === user.id);
}

export function trackingSessionExpired(expiresAt: Date | null | undefined): boolean {
  return Boolean(expiresAt && expiresAt.getTime() <= Date.now());
}

export function sessionTtlHours(): number {
  return 1;
}

export function buildTrackingWindow(now = new Date()) {
  const expiresAt = new Date(now.getTime() + sessionTtlHours() * 60 * 60 * 1000);
  return { expiresAt, retentionUntil: expiresAt };
}

type EmitTarget = {
  institutionId?: string;
  sessionId?: string;
};

/**
 * Emit a real-time event through Socket.IO when the custom server is running.
 * Route handlers still work without it (clients fall back to polling).
 */
export function emitEmergencyEvent(
  target: EmitTarget,
  event: string,
  payload: Record<string, unknown>,
): void {
  const io = (globalThis as unknown as { __emergencyIO?: { to: (room: string) => { emit: (e: string, p: unknown) => void } } }).__emergencyIO;
  if (!io) return;
  if (target.institutionId) io.to(`institution:${target.institutionId}`).emit(event, payload);
  if (target.sessionId) io.to(`tracking:${target.sessionId}`).emit(event, payload);
}

export async function notifySupervisors(
  institutionId: string,
  data: {
    type: string;
    title: string;
    body: string;
    reportId?: string;
    referralId?: string;
  },
): Promise<void> {
  const supervisors = await prisma.staffUser.findMany({
    where: { institutionId, role: "ADMIN", active: true },
    select: { id: true },
  });
  if (supervisors.length === 0) return;

  await prisma.notification.createMany({
    data: supervisors.map((supervisor) => ({
      audience: "STAFF" as const,
      channel: "IN_APP" as const,
      type: data.type,
      title: data.title,
      body: data.body,
      reportId: data.reportId,
      referralId: data.referralId,
      institutionId,
      staffUserId: supervisor.id,
    })),
  });
}

export async function notifySurvivor(
  reportId: string,
  referralId: string,
  data: { type: string; title: string; body: string },
): Promise<void> {
  const report = await prisma.report.findUnique({
    where: { id: reportId },
    select: { notificationsEnabled: true },
  });
  if (!report?.notificationsEnabled) return;

  await prisma.notification.create({
    data: {
      audience: "SURVIVOR",
      channel: "IN_APP",
      type: data.type,
      title: data.title,
      body: data.body,
      reportId,
      referralId,
    },
  });
}

export async function logLocationAccessOnce(
  sessionId: string,
  actorType: string,
  actorId: string | null,
  action: string,
  details = "",
): Promise<void> {
  const cutoff = new Date(Date.now() - 2 * 60 * 1000);
  const recent = await prisma.locationAccessLog.findFirst({
    where: {
      sessionId,
      actorType,
      actorId,
      action,
      createdAt: { gte: cutoff },
    },
    select: { id: true },
  });
  if (recent) return;
  await prisma.locationAccessLog.create({
    data: { sessionId, actorType, actorId, action, details },
  });
}

/** Expired sessions lose their latest coordinates and access logs. */
export async function purgeExpiredTrackingLocations(): Promise<void> {
  const now = new Date();
  const expiredSessions = await prisma.trackingSession.findMany({
    where: { expiresAt: { lte: now } },
    select: { id: true },
  });
  const expiredIds = expiredSessions.map((session) => session.id);
  if (expiredIds.length > 0) {
    await prisma.$transaction([
      prisma.trackingLocation.deleteMany({ where: { sessionId: { in: expiredIds } } }),
      prisma.trackingSession.updateMany({
        where: {
          id: { in: expiredIds },
          OR: [{ survivorSharingStoppedAt: null }, { responderSharingStoppedAt: null }],
        },
        data: {
          survivorSharingStoppedAt: now,
          responderSharingStoppedAt: now,
          survivorStopReason: "Tracking session expired",
        },
      }),
    ]);
  }
  await prisma.trackingLocation.deleteMany({
    where: { session: { retentionUntil: { lt: now } } },
  });
  await prisma.locationAccessLog.deleteMany({
    where: { session: { retentionUntil: { lt: now } } },
  });
}

/**
 * Delay detection for supervisors. Called on dashboard reads so the prototype
 * does not need a separate background worker.
 */
export async function checkEmergencyDelays(institutionId: string): Promise<void> {
  const delayMs = Number(process.env.EMERGENCY_DELAY_MINUTES || 10) * 60 * 1000;
  const cutoff = new Date(Date.now() - (Number.isFinite(delayMs) && delayMs > 0 ? delayMs : 10 * 60 * 1000));

  const responses = await prisma.emergencyResponse.findMany({
    where: {
      institutionId,
      delayNotifiedAt: null,
      status: { in: ["RECEIVED", "ASSIGNED", "EN_ROUTE"] },
      createdAt: { lt: cutoff },
    },
    include: {
      report: { select: { reference: true } },
      assignments: { where: { status: "ACCEPTED" } },
      statusHistory: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    take: 20,
  });

  for (const response of responses) {
    const noResponder = response.assignments.length === 0;
    const latestStatus = response.statusHistory[0];
    const staleEnRoute =
      response.status === "EN_ROUTE" && Boolean(latestStatus && latestStatus.createdAt < cutoff);

    if (!noResponder && !staleEnRoute) continue;

    await prisma.$transaction(async (tx) => {
      await tx.emergencyResponse.update({
        where: { id: response.id },
        data: { delayNotifiedAt: new Date() },
      });
      await tx.notification.createMany({
        data: (
          await tx.staffUser.findMany({
            where: { institutionId, role: "ADMIN", active: true },
            select: { id: true },
          })
        ).map((supervisor) => ({
          audience: "STAFF" as const,
          channel: "IN_APP" as const,
          type: "EMERGENCY_RESPONSE_DELAYED",
          title: noResponder ? "Urgent case still unassigned" : "Emergency response delayed",
          body: noResponder
            ? `Urgent case ${response.report.reference} has no accepted responder. Please assign or escalate.`
            : `Responder for urgent case ${response.report.reference} has not arrived within the expected window.`,
          reportId: response.reportId,
          referralId: response.referralId,
          institutionId,
          staffUserId: supervisor.id,
        })),
      });
      await tx.auditLog.create({
        data: {
          reportId: response.reportId,
          actorType: "SYSTEM",
          action: "EMERGENCY_RESPONSE_DELAYED",
          details: `response=${response.id};reason=${noResponder ? "unassigned" : "en_route_timeout"}`,
        },
      });
    });

    emitEmergencyEvent({ institutionId }, "emergency:changed", {
      responseId: response.id,
      reason: "delay",
    });
  }
}
