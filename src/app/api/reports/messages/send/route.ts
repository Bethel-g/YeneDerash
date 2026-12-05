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
    const referralId = String(body?.referralId || "").trim();
    const text = String(body?.body || "").trim().slice(0, 2000);
    if (!referralId || !text) {
      return NextResponse.json({ ok: false, message: "Missing required fields." }, { status: 400 });
    }

    const referral = report.referrals.find((r) => r.id === referralId);
    if (!referral) return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
    if (referral.conversationStatus === "CLOSED" || referral.conversationStatus === "PAUSED") {
      return NextResponse.json({ ok: false, message: "Conversation is not accepting messages right now." }, { status: 400 });
    }

    const msg = await prisma.$transaction(async (tx) => {
      const created = await tx.caseMessage.create({
        data: {
          referralId: referral.id,
          senderType: "SURVIVOR",
          body: text,
          readBySurvivorAt: new Date(),
        },
      });

      await tx.referral.update({ where: { id: referral.id }, data: { conversationStatus: "WAITING_FOR_INSTITUTION" } });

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
            title: "New secure message from survivor",
            body: `A survivor sent a new secure message for referral ${report.reference}.`,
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
