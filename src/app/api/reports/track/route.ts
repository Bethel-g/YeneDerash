import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySurvivorAccess } from "@/lib/access-guard";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const access = await verifySurvivorAccess(body?.reference, body?.code);
    if (!access.ok) {
      const status = access.reason === "rate_limited" ? 429 : 404;
      const message = access.reason === "rate_limited"
        ? "Too many attempts. Please wait and try again."
        : "Not found.";
      return NextResponse.json({ ok: false, message }, { status });
    }
    const report = access.report;

    await prisma.auditLog.create({
      data: {
        reportId: report.id,
        actorType: "SURVIVOR",
        action: "REPORT_TRACKED",
        details: "reference+credential verified",
      },
    });

    return NextResponse.json({
      ok: true,
      report: {
        reference: report.reference,
        reportType: report.reportType,
        isUrgent: report.isUrgent,
        createdAt: report.createdAt.toISOString(),
        notificationsEnabled: report.notificationsEnabled,
        preferredChannel: report.preferredChannel,
        referrals: report.referrals.map((r) => ({
          id: r.id,
          institutionName: r.institution.name,
          institutionType: r.institution.type,
          status: r.status,
          conversationStatus: r.conversationStatus,
          acknowledgedAt: r.acknowledgedAt ? r.acknowledgedAt.toISOString() : null,
        })),
      },
    });
  } catch (err) {
    console.error("POST /api/reports/track error", err);
    return NextResponse.json({ ok: false, message: "Could not check status." }, { status: 500 });
  }
}
