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
        report: true,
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
          violenceTypes: r.report.violenceTypes,
          description: r.report.description,
          locationText: r.report.locationText,
          gpsLat: r.report.gpsLat,
          gpsLng: r.report.gpsLng,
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
