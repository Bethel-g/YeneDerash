import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staff-auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getStaffSession();
    if (!session) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });

    const referrals = await prisma.referral.findMany({
      where: { institutionId: session.user.institutionId },
      include: {
        report: {
          include: {
            evidence: {
              select: { id: true, originalName: true, mimeType: true, size: true, createdAt: true },
            },
          },
        },
        acknowledgedBy: { select: { name: true } },
      },
      orderBy: [{ report: { isUrgent: "desc" } }, { createdAt: "desc" }],
    });

    return NextResponse.json({
      ok: true,
      referrals: referrals.map((r) => ({
        id: r.id,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
        acknowledgedAt: r.acknowledgedAt ? r.acknowledgedAt.toISOString() : null,
        acknowledgedBy: r.acknowledgedBy?.name || null,
        report: {
          id: r.report.id,
          reference: r.report.reference,
          reportType: r.report.reportType,
          isUrgent: r.report.isUrgent,
          reportingType: r.report.reportingType,
          violenceTypes: r.report.violenceTypes,
          description: r.report.description,
          incidentDate: r.report.incidentDate ? r.report.incidentDate.toISOString() : null,
          incidentTime: r.report.incidentTime,
          ongoingIncident: r.report.ongoingIncident,
          locationText: r.report.locationText,
          region: r.report.region,
          city: r.report.city,
          zone: r.report.zone,
          woreda: r.report.woreda,
          kebele: r.report.kebele,
          gpsLat: r.report.gpsLat,
          gpsLng: r.report.gpsLng,
          survivorName: r.report.survivorName,
          survivorAge: r.report.survivorAge,
          survivorPhone: r.report.survivorPhone,
          safeContact: r.report.safeContact,
          perpetratorRelationship: r.report.perpetratorRelationship,
          perpetratorName: r.report.perpetratorName,
          perpetratorDetails: r.report.perpetratorDetails,
          supportRequired: r.report.supportRequired,
          evidence: r.report.evidence.map((item) => ({
            id: item.id,
            originalName: item.originalName,
            mimeType: item.mimeType,
            size: item.size,
            createdAt: item.createdAt.toISOString(),
          })),
          createdAt: r.report.createdAt.toISOString(),
          language: r.report.language,
        },
      })),
    });
  } catch (err) {
    console.error("GET /api/staff/referrals error", err);
    return NextResponse.json({ ok: false, message: "Could not load referrals." }, { status: 500 });
  }
}
