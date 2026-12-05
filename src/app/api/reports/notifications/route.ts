import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySurvivorAccess } from "@/lib/access-guard";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const access = await verifySurvivorAccess(body?.reference, body?.code);
    if (!access.ok) {
      const status = access.reason === "rate_limited" ? 429 : 404;
      return NextResponse.json({ ok: false, message: status === 429 ? "Too many attempts. Please wait and try again." : "Not found." }, { status });
    }
    const report = access.report;

    const notifications = await prisma.notification.findMany({
      where: { reportId: report.id, audience: "SURVIVOR" },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    return NextResponse.json({
      ok: true,
      notifications: notifications.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        body: n.body,
        isRead: n.isRead,
        createdAt: n.createdAt.toISOString(),
      })),
      referrals: report.referrals.map((referral) => ({
        id: referral.id,
        institutionName: referral.institution.name,
        institutionType: referral.institution.type,
        status: referral.status,
        acknowledgedAt: referral.acknowledgedAt ? referral.acknowledgedAt.toISOString() : null,
      })),
    });
  } catch (err) {
    console.error("reports/notifications error", err);
    return NextResponse.json({ ok: false, message: "Could not load notifications." }, { status: 500 });
  }
}
