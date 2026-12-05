import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCode } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const reference = String(body?.reference || "").trim().toUpperCase();
    const code = String(body?.code || "").trim().toUpperCase();
    if (!reference || !code) {
      return NextResponse.json({ ok: false, message: "Missing reference or code." }, { status: 400 });
    }

    const report = await prisma.report.findUnique({
      where: { reference },
      include: {
        referrals: {
          include: { institution: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    // Do not reveal whether reference exists; require both reference+code.
    if (!report || !verifyCode(code, report.verificationCodeHash)) {
      return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
    }

    await prisma.auditLog.create({
      data: {
        reportId: report.id,
        actorType: "SURVIVOR",
        action: "REPORT_TRACKED",
        details: "reference+code verified",
      },
    });

    return NextResponse.json({
      ok: true,
      report: {
        reference: report.reference,
        reportType: report.reportType,
        isUrgent: report.isUrgent,
        createdAt: report.createdAt.toISOString(),
        referrals: report.referrals.map((r) => ({
          id: r.id,
          institutionName: r.institution.name,
          institutionType: r.institution.type,
          status: r.status,
          acknowledgedAt: r.acknowledgedAt ? r.acknowledgedAt.toISOString() : null,
        })),
      },
    });
  } catch (err) {
    console.error("POST /api/reports/track error", err);
    return NextResponse.json({ ok: false, message: "Could not check status." }, { status: 500 });
  }
}
