import { NextResponse } from "next/server";
import type { EmergencyResponseStatus } from "@prisma/client";
import { getStaffSession } from "@/lib/staff-auth";
import { prisma } from "@/lib/prisma";
import {
  ACTIVE_EMERGENCY_STATUSES,
  EMERGENCY_STATUS_LABELS,
  canViewLiveSurvivorLocation,
  checkEmergencyDelays,
  logLocationAccessOnce,
  purgeExpiredTrackingLocations,
} from "@/lib/emergency";
import { serializeEmergencyResponse } from "@/lib/emergency-serialize";

export async function GET(req: Request) {
  try {
    const session = await getStaffSession();
    if (!session) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });

    const url = new URL(req.url);
    const filter = url.searchParams.get("filter") || "active";
    const statusWhere =
      filter === "pending"
        ? { status: "RECEIVED" as const }
        : filter === "assigned"
          ? { status: { in: ["ASSIGNED", "EN_ROUTE"] as EmergencyResponseStatus[] } }
          : filter === "completed"
            ? { status: { in: ["CLOSED", "CANCELLED"] as EmergencyResponseStatus[] } }
            : filter === "all"
              ? {}
              : { status: { in: ACTIVE_EMERGENCY_STATUSES } };

    await checkEmergencyDelays(session.user.institutionId);
    await purgeExpiredTrackingLocations();

    const responses = await prisma.emergencyResponse.findMany({
      where: { institutionId: session.user.institutionId, ...statusWhere },
      include: {
        institution: true,
        referral: true,
        report: { select: { reference: true, isUrgent: true, reportType: true, locationText: true } },
        statusHistory: { orderBy: { createdAt: "asc" } },
        assignments: { include: { staff: { select: { id: true, name: true, role: true } } } },
        trackingSession: { include: { locations: true } },
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 100,
    });

    const serialized = [];
    for (const response of responses) {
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
      serialized.push({
        ...serializedResponse,
        tracking: canSeeSurvivor ? serializedResponse.tracking : null,
        liveLocationRestricted: !canSeeSurvivor,
        assignedToMe: acceptedStaffId === session.user.id,
        canAccept: ["RECEIVED", "ASSIGNED"].includes(response.status) && !accepted,
        reportReference: response.report.reference,
        reportType: response.report.reportType,
        locationText: canSeeSurvivor ? response.report.locationText : "",
      });
    }

    return NextResponse.json({
      ok: true,
      responses: serialized,
      counts: {
        active: serialized.filter((item) => ACTIVE_EMERGENCY_STATUSES.includes(item.status)).length,
        pending: serialized.filter((item) => item.status === "RECEIVED").length,
        assigned: serialized.filter((item) => ["ASSIGNED", "EN_ROUTE"].includes(item.status)).length,
        completed: serialized.filter((item) => ["CLOSED", "CANCELLED"].includes(item.status)).length,
      },
      currentUser: { id: session.user.id, role: session.user.role },
    });
  } catch (err) {
    console.error("GET /api/staff/emergency error", err);
    return NextResponse.json({ ok: false, message: "Could not load emergency responses." }, { status: 500 });
  }
}
