import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staff-auth";
import { prisma } from "@/lib/prisma";
import {
  EMERGENCY_STATUS_LABELS,
  canViewLiveSurvivorLocation,
  logLocationAccessOnce,
  purgeExpiredTrackingLocations,
} from "@/lib/emergency";
import { serializeEmergencyResponse } from "@/lib/emergency-serialize";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getStaffSession();
    if (!session) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });

    await purgeExpiredTrackingLocations();
    const response = await prisma.emergencyResponse.findUnique({
      where: { id: params.id },
      include: {
        institution: true,
        referral: true,
        report: { select: { reference: true, isUrgent: true, reportType: true, locationText: true } },
        statusHistory: { orderBy: { createdAt: "asc" } },
        assignments: { include: { staff: { select: { id: true, name: true, role: true } } } },
        trackingSession: { include: { locations: true } },
      },
    });
    if (!response || response.institutionId !== session.user.institutionId) {
      return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
    }

    const accepted = response.assignments.find((assignment) => assignment.status === "ACCEPTED");
    const acceptedStaffId = accepted?.staffId ?? null;
    const canSeeSurvivor = canViewLiveSurvivorLocation(session.user, response, acceptedStaffId);
    if (canSeeSurvivor && response.trackingSession) {
      await logLocationAccessOnce(
        response.trackingSession.id,
        "STAFF",
        session.user.id,
        "VIEW_LIVE_LOCATION",
        `response=${response.id}`,
      );
    }

    const serializedResponse = serializeEmergencyResponse(
      response,
      {
        includeSurvivorLocation: canSeeSurvivor,
        includeResponderLocation: canSeeSurvivor,
        includeDestination: canSeeSurvivor,
      },
      EMERGENCY_STATUS_LABELS[response.status],
    );
    return NextResponse.json({
      ok: true,
      response: {
        ...serializedResponse,
        tracking: canSeeSurvivor ? serializedResponse.tracking : null,
        liveLocationRestricted: !canSeeSurvivor,
        assignedToMe: acceptedStaffId === session.user.id,
        canAccept: ["RECEIVED", "ASSIGNED"].includes(response.status) && !accepted,
        reportReference: response.report.reference,
        reportType: response.report.reportType,
        locationText: canSeeSurvivor ? response.report.locationText : "",
      },
    });
  } catch (err) {
    console.error("GET /api/staff/emergency/[id] error", err);
    return NextResponse.json({ ok: false, message: "Could not load emergency response." }, { status: 500 });
  }
}
