import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySurvivorAccess } from "@/lib/access-guard";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const access = await verifySurvivorAccess(body?.reference, body?.code);
    if (!access.ok) return NextResponse.json({ ok: false, message: "Not found." }, { status: access.reason === "rate_limited" ? 429 : 404 });

    const referralId = String(body?.referralId || "");
    const action = String(body?.action || "");
    const referral = access.report.referrals.find((r) => r.id === referralId);
    if (!referral) return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });

    const map: Record<string, "PAUSED" | "OPEN" | "CLOSED"> = { pause: "PAUSED", resume: "OPEN", close: "CLOSED" };
    const next = map[action];
    if (!next) return NextResponse.json({ ok: false, message: "Invalid action." }, { status: 400 });

    await prisma.$transaction(async (tx) => {
      await tx.referral.update({ where: { id: referral.id }, data: { conversationStatus: next } });
      await tx.caseMessage.create({
        data: {
          referralId: referral.id,
          senderType: "SYSTEM",
          body: next === "PAUSED" ? "Survivor paused this conversation." : next === "CLOSED" ? "Survivor closed this conversation." : "Survivor reopened this conversation.",
        },
      });
      await tx.auditLog.create({
        data: { reportId: access.report.id, actorType: "SURVIVOR", action: "CONVERSATION_STATUS_CHANGED", details: `referral=${referral.id};status=${next}` },
      });
    });

    return NextResponse.json({ ok: true, conversationStatus: next });
  } catch (err) {
    console.error("conversation-status error", err);
    return NextResponse.json({ ok: false, message: "Could not update conversation." }, { status: 500 });
  }
}
