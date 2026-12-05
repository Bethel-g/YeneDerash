import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staff-auth";
import { prisma } from "@/lib/prisma";
import {
  EMERGENCY_STATUS_LABELS,
  canTransitionStatus,
  emitEmergencyEvent,
  isTerminalEmergencyStatus,
  notifySurvivor,
} from "@/lib/emergency";
import { serializeEmergencyResponse } from "@/lib/emergency-serialize";

const ALLOWED_FIELD_STATUSES = new Set(["EN_ROUTE", "ARRIVED", "IN_PROGRESS", "CLOSED", "CANCELLED"]);

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getStaffSession();
    if (!session) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const nextStatus = String(body?.status || "").toUpperCase();
    if (!ALLOWED_FIELD_STATUSES.has(nextStatus)) {
      return NextResponse.json({ ok: false, message: "Invalid response status." }, { status: 400 });
    }
    const note = String(body?.note || "").trim().slice(0, 500);

    const response = await prisma.emergencyResponse.findUnique({
      where: { id: params.id },
      include: {
        institution: true,
        referral: true,
        report: { select: { reference: true } },
        assignments: { include: { staff: { select: { id: true, name: true, role: true } } } },
        trackingSession: { include: { locations: true } },
        statusHistory: { orderBy: { createdAt: "asc" } },
      },
    });
    if (!response || response.institutionId !== session.user.institutionId) {
      return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
    }
    if (isTerminalEmergencyStatus(response.status)) {
      return NextResponse.json({ ok: false, message: "This case is already closed." }, { status: 400 });
    }

    const accepted = response.assignments.find((assignment) => assignment.status === "ACCEPTED");
    const isAssigned = accepted?.staffId === session.user.id;
    if (!isAssigned && session.user.role !== "ADMIN") {
      return NextResponse.json(
        { ok: false, message: "Only the assigned responder or an authorized supervisor can update this case." },
        { status: 403 },
      );
    }

    const typedStatus = nextStatus as typeof response.status;
    if (typedStatus === response.status) {
      return NextResponse.json({ ok: true, already: true, status: response.status });
    }
    if (!canTransitionStatus(response.status, typedStatus)) {
      return NextResponse.json(
        { ok: false, message: `Cannot change status from ${EMERGENCY_STATUS_LABELS[response.status]} to ${nextStatus}.` },
        { status: 400 },
      );
    }

    const now = new Date();
    await prisma.$transaction(async (tx) => {
      await tx.emergencyResponse.update({
        where: { id: response.id },
        data: { status: typedStatus },
      });
      await tx.emergencyStatusEvent.create({
        data: {
          responseId: response.id,
          status: typedStatus,
          note,
          actorType: "STAFF",
          actorId: session.user.id,
        },
      });
      await tx.auditLog.create({
        data: {
          reportId: response.reportId,
          actorType: "STAFF",
          actorId: session.user.id,
          action: "EMERGENCY_STATUS_CHANGED",
          details: `response=${response.id};status=${typedStatus}`,
        },
      });

      if (response.trackingSession && ["ARRIVED", "IN_PROGRESS", "CLOSED", "CANCELLED"].includes(typedStatus)) {
        await tx.trackingSession.update({
          where: { id: response.trackingSession.id },
          data: {
            survivorSharingStoppedAt: now,
            responderSharingStoppedAt: now,
            survivorStopReason: `Tracking stopped when response status changed to ${typedStatus}`,
          },
        });
        await tx.trackingLocation.deleteMany({
          where: { sessionId: response.trackingSession.id },
        });
      }

      const message =
        typedStatus === "EN_ROUTE"
          ? "The responder is on the way."
          : typedStatus === "ARRIVED"
            ? "The responder has arrived."
            : typedStatus === "IN_PROGRESS"
              ? "Assistance is in progress."
              : typedStatus === "CLOSED"
                ? "This emergency case has been closed."
                : "This emergency response was cancelled.";
      await tx.caseMessage.create({
        data: { referralId: response.referralId, senderType: "SYSTEM", body: message },
      });
    });

    const survivorCopy: Record<string, { title: string; body: string }> = {
      EN_ROUTE: {
        title: "Responder is on the way",
        body: `${accepted?.staff.name || "Your responder"} is traveling to your shared location. Follow the live map for updates.`,
      },
      ARRIVED: {
        title: "Responder arrived",
        body: `${accepted?.staff.name || "Your responder"} marked arrival at your location.`,
      },
      IN_PROGRESS: {
        title: "Assistance in progress",
        body: "Your emergency case is now marked as assistance in progress.",
      },
      CLOSED: {
        title: "Emergency case closed",
        body: "The emergency response has been closed. You can still use secure messages if you need follow-up support.",
      },
      CANCELLED: {
        title: "Emergency response cancelled",
        body: "The emergency response was cancelled. Contact the institution through secure messages if you still need help.",
      },
    };
    const copy = survivorCopy[typedStatus];
    if (copy) {
      await notifySurvivor(response.reportId, response.referralId, {
        type: `EMERGENCY_${typedStatus}`,
        title: copy.title,
        body: copy.body,
      });
    }

    // Notify the responder and supervisors on arrival (both parties).
    if (typedStatus === "ARRIVED") {
      const recipients = await prisma.staffUser.findMany({
        where: {
          institutionId: response.institutionId,
          active: true,
          OR: [{ role: "ADMIN" }, ...(accepted ? [{ id: accepted.staffId }] : [])],
        },
        select: { id: true },
      });
      if (recipients.length > 0) {
        await prisma.notification.createMany({
          data: recipients.map((recipient) => ({
            audience: "STAFF" as const,
            channel: "IN_APP" as const,
            type: "EMERGENCY_ARRIVED",
            title: "Responder arrived",
            body: `Responder marked arrival for urgent case ${response.report.reference}.`,
            reportId: response.reportId,
            referralId: response.referralId,
            institutionId: response.institutionId,
            staffUserId: recipient.id,
          })),
        });
      }
    }

    emitEmergencyEvent(
      { institutionId: response.institutionId, sessionId: response.trackingSession?.id },
      "emergency:status",
      { responseId: response.id, status: typedStatus },
    );

    const refreshed = await prisma.emergencyResponse.findUnique({
      where: { id: response.id },
      include: {
        institution: true,
        referral: true,
        report: { select: { reference: true, isUrgent: true, reportType: true, locationText: true } },
        statusHistory: { orderBy: { createdAt: "asc" } },
        assignments: { include: { staff: { select: { id: true, name: true, role: true } } } },
        trackingSession: { include: { locations: true } },
      },
    });
    if (!refreshed) return NextResponse.json({ ok: false, message: "Could not reload status." }, { status: 500 });

    const refreshedAccepted = refreshed.assignments.find((assignment) => assignment.status === "ACCEPTED");
    const canSeeLiveLocation = refreshedAccepted?.staffId === session.user.id;
    const serializedResponse = serializeEmergencyResponse(
      refreshed,
      {
        includeSurvivorLocation: canSeeLiveLocation,
        includeResponderLocation: canSeeLiveLocation,
        includeDestination: canSeeLiveLocation,
      },
      EMERGENCY_STATUS_LABELS[refreshed.status],
    );
    return NextResponse.json({
      ok: true,
      response: {
        ...serializedResponse,
        tracking: canSeeLiveLocation ? serializedResponse.tracking : null,
        liveLocationRestricted: !canSeeLiveLocation,
        assignedToMe: refreshedAccepted?.staffId === session.user.id,
        canAccept: false,
        reportReference: refreshed.report.reference,
        locationText: canSeeLiveLocation ? refreshed.report.locationText : "",
      },
    });
  } catch (err) {
    console.error("POST /api/staff/emergency/[id]/status error", err);
    return NextResponse.json({ ok: false, message: "Could not update response status." }, { status: 500 });
  }
}
