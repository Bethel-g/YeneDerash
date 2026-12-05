import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staff-auth";
import { prisma } from "@/lib/prisma";
import {
  EMERGENCY_STATUS_LABELS,
  emitEmergencyEvent,
  isTerminalEmergencyStatus,
  notifySurvivor,
  notifySupervisors,
} from "@/lib/emergency";
import { serializeEmergencyResponse } from "@/lib/emergency-serialize";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getStaffSession();
    if (!session) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const action = String(body?.action || "").toLowerCase();
    if (action !== "accept" && action !== "reject") {
      return NextResponse.json({ ok: false, message: "Invalid assignment action." }, { status: 400 });
    }
    const note = String(body?.note || "").trim().slice(0, 500);

    const response = await prisma.emergencyResponse.findUnique({
      where: { id: params.id },
      include: {
        institution: true,
        referral: true,
        report: { select: { id: true, reference: true } },
        assignments: { include: { staff: { select: { id: true, name: true, role: true } } } },
        trackingSession: { include: { locations: true } },
        statusHistory: { orderBy: { createdAt: "asc" } },
      },
    });
    if (!response || response.institutionId !== session.user.institutionId) {
      return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
    }
    if (isTerminalEmergencyStatus(response.status)) {
      return NextResponse.json({ ok: false, message: "This emergency case is already closed." }, { status: 400 });
    }

    const currentAccepted = response.assignments.find((assignment) => assignment.status === "ACCEPTED");
    if (currentAccepted?.staffId === session.user.id && action === "reject") {
      return NextResponse.json(
        { ok: false, message: "An accepted response cannot be rejected. Update the response status instead." },
        { status: 409 },
      );
    }
    if (currentAccepted && currentAccepted.staffId !== session.user.id && action === "accept") {
      return NextResponse.json(
        { ok: false, message: "Another responder has already accepted this case." },
        { status: 409 },
      );
    }

    const now = new Date();
    let noResponderAvailable = false;

    await prisma.$transaction(async (tx) => {
      if (action === "accept") {
        await tx.emergencyAssignment.upsert({
          where: { responseId_staffId: { responseId: response.id, staffId: session.user.id } },
          create: {
            responseId: response.id,
            staffId: session.user.id,
            status: "ACCEPTED",
            note,
            respondedAt: now,
          },
          update: { status: "ACCEPTED", note, respondedAt: now },
        });
        await tx.emergencyAssignment.updateMany({
          where: { responseId: response.id, staffId: { not: session.user.id }, status: "ACCEPTED" },
          data: { status: "REJECTED", respondedAt: now },
        });

        const nextStatus = response.status === "RECEIVED" ? "ASSIGNED" : response.status;
        await tx.emergencyResponse.update({
          where: { id: response.id },
          data: { status: nextStatus },
        });
        if (nextStatus === "ASSIGNED" && response.status !== "ASSIGNED") {
          await tx.emergencyStatusEvent.create({
            data: {
              responseId: response.id,
              status: "ASSIGNED",
              note: note || `Responder ${session.user.name} accepted the case.`,
              actorType: "STAFF",
              actorId: session.user.id,
            },
          });
        }

        await tx.referral.update({
          where: { id: response.referralId },
          data: {
            assignedStaffId: session.user.id,
            assignedAt: response.referral.assignedAt ?? now,
            acknowledgedById: response.referral.acknowledgedById ?? session.user.id,
            acknowledgedAt: response.referral.acknowledgedAt ?? now,
            status: response.referral.status === "PENDING_DELIVERY" ? "ACKNOWLEDGED" : response.referral.status,
          },
        });

        await tx.caseMessage.create({
          data: {
            referralId: response.referralId,
            senderType: "SYSTEM",
            body: `${session.user.name} accepted this emergency response assignment.`,
          },
        });

        await tx.auditLog.create({
          data: {
            reportId: response.reportId,
            actorType: "STAFF",
            actorId: session.user.id,
            action: "EMERGENCY_ASSIGNMENT_ACCEPTED",
            details: `response=${response.id};institution=${response.institutionId}`,
          },
        });
      } else {
        await tx.emergencyAssignment.upsert({
          where: { responseId_staffId: { responseId: response.id, staffId: session.user.id } },
          create: {
            responseId: response.id,
            staffId: session.user.id,
            status: "REJECTED",
            note,
            respondedAt: now,
          },
          update: { status: "REJECTED", note, respondedAt: now },
        });
        await tx.auditLog.create({
          data: {
            reportId: response.reportId,
            actorType: "STAFF",
            actorId: session.user.id,
            action: "EMERGENCY_ASSIGNMENT_REJECTED",
            details: `response=${response.id}`,
          },
        });

        const staffCount = await tx.staffUser.count({
          where: { institutionId: response.institutionId, active: true },
        });
        const rejectedCount = await tx.emergencyAssignment.count({
          where: { responseId: response.id, status: "REJECTED" },
        });
        const acceptedCount = await tx.emergencyAssignment.count({
          where: { responseId: response.id, status: "ACCEPTED" },
        });
        noResponderAvailable = acceptedCount === 0 && staffCount > 0 && rejectedCount >= staffCount;
      }
    });

    if (action === "accept") {
      await notifySurvivor(response.reportId, response.referralId, {
        type: "EMERGENCY_RESPONDER_ASSIGNED",
        title: "A responder accepted your case",
        body: `${session.user.name} from ${response.institution.name} accepted your emergency case. You can follow the response on the live tracking screen.`,
      });
      await notifySupervisors(response.institutionId, {
        type: "EMERGENCY_RESPONDER_ASSIGNED",
        title: "Emergency responder assigned",
        body: `${session.user.name} accepted urgent case ${response.report.reference}.`,
        reportId: response.reportId,
        referralId: response.referralId,
      });
    }

    if (noResponderAvailable) {
      await notifySupervisors(response.institutionId, {
        type: "EMERGENCY_NO_RESPONDER",
        title: "No responder available",
        body: `All available staff declined urgent case ${response.report.reference}. Please assign a supervisor or escalate.`,
        reportId: response.reportId,
        referralId: response.referralId,
      });
    }

    emitEmergencyEvent(
      { institutionId: response.institutionId, sessionId: response.trackingSession?.id },
      "emergency:assignment",
      { responseId: response.id, action },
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
    if (!refreshed) return NextResponse.json({ ok: false, message: "Could not reload assignment." }, { status: 500 });

    const accepted = refreshed.assignments.find((assignment) => assignment.status === "ACCEPTED");
    const canSeeLiveLocation = accepted?.staffId === session.user.id;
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
        assignedToMe: accepted?.staffId === session.user.id,
        canAccept: ["RECEIVED", "ASSIGNED"].includes(refreshed.status) && !accepted,
        reportReference: refreshed.report.reference,
        locationText: canSeeLiveLocation ? refreshed.report.locationText : "",
      },
    });
  } catch (err) {
    console.error("POST /api/staff/emergency/[id]/assign error", err);
    return NextResponse.json({ ok: false, message: "Could not update assignment." }, { status: 500 });
  }
}
