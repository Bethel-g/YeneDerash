import { NextResponse } from "next/server";
import { verifySurvivorAccess } from "@/lib/access-guard";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const access = await verifySurvivorAccess(body?.reference, body?.code);
    if (!access.ok) {
      const status = access.reason === "rate_limited" ? 429 : 404;
      return NextResponse.json(
        { ok: false, message: status === 429 ? "Too many attempts. Please wait and try again." : "Not found." },
        { status },
      );
    }

    const referralId = String(body?.referralId || "").trim();
    if (!access.report.isUrgent || !access.report.referrals.some((referral) => referral.id === referralId)) {
      return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
    }

    const landmark = String(body?.landmark || "").replace(/\u0000/g, "").trim().slice(0, 200);
    await prisma.$transaction([
      prisma.report.update({
        where: { id: access.report.id },
        data: { locationText: landmark },
      }),
      prisma.auditLog.create({
        data: {
          reportId: access.report.id,
          actorType: "SURVIVOR",
          action: "EMERGENCY_LANDMARK_UPDATED",
          details: "Survivor updated the emergency landmark.",
        },
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/reports/emergency/landmark error", err);
    return NextResponse.json({ ok: false, message: "Could not save the landmark." }, { status: 500 });
  }
}
