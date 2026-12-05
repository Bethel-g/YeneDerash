import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCode } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const reference = String(body?.reference || "").trim().toUpperCase();
    const code = String(body?.code || "").trim().toUpperCase();
    const referralId = String(body?.referralId || "").trim();
    const text = String(body?.body || "").trim().slice(0, 2000);
    if (!reference || !code || !referralId || !text) {
      return NextResponse.json({ ok: false, message: "Missing required fields." }, { status: 400 });
    }

    const report = await prisma.report.findUnique({
      where: { reference },
      include: { referrals: { include: { institution: true } } },
    });
    if (!report || !verifyCode(code, report.verificationCodeHash)) {
      return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
    }

    const referral = report.referrals.find((r) => r.id === referralId);
    if (!referral) return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });

    const msg = await prisma.$transaction(async (tx) => {
      const created = await tx.caseMessage.create({
        data: {
          referralId: referral.id,
          senderType: "SURVIVOR",
          body: text,
          readBySurvivorAt: new Date(),
        },
      });

      // Notify assigned staff, or all active staff in institution if none assigned
      const staffTargets = referral.assignedStaffId
        ? [{ id: referral.assignedStaffId }]
        : await tx.staffUser.findMany({ where: { institutionId: referral.institutionId, active: true }, select: { id: true } });

      for (const staff of staffTargets) {
        await tx.notification.create({
          data: {
            audience: "STAFF",
            channel: "IN_APP",
            type: "NEW_MESSAGE",
            title: "New message from survivor",
            body: `A survivor sent a new message for referral ${report.reference}.`,
            reportId: report.id,
            referralId: referral.id,
            institutionId: referral.institutionId,
            staffUserId: staff.id,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          reportId: report.id,
          actorType: "SURVIVOR",
          action: "SURVIVOR_MESSAGE_SENT",
          details: `referral=${referral.id}`,
        },
      });

      return created;
    });

    return NextResponse.json({ ok: true, message: { id: msg.id, createdAt: msg.createdAt.toISOString() } }, { status: 201 });
  } catch (err) {
    console.error("messages/send error", err);
    return NextResponse.json({ ok: false, message: "Could not send message." }, { status: 500 });
  }
}
