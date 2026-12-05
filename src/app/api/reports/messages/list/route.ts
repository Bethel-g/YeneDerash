import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCode } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const reference = String(body?.reference || "").trim().toUpperCase();
    const code = String(body?.code || "").trim().toUpperCase();
    if (!reference || !code) return NextResponse.json({ ok: false, message: "Missing reference or code." }, { status: 400 });

    const report = await prisma.report.findUnique({
      where: { reference },
      include: {
        referrals: {
          include: {
            institution: true,
            messages: { orderBy: { createdAt: "asc" }, include: { senderStaff: { select: { name: true } } } },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    if (!report || !verifyCode(code, report.verificationCodeHash)) {
      return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
    }

    // mark staff/system messages as read by survivor
    const referralIds = report.referrals.map((r) => r.id);
    await prisma.caseMessage.updateMany({
      where: { referralId: { in: referralIds }, senderType: { in: ["STAFF", "SYSTEM"] }, readBySurvivorAt: null },
      data: { readBySurvivorAt: new Date() },
    });
    await prisma.notification.updateMany({
      where: { reportId: report.id, audience: "SURVIVOR", isRead: false },
      data: { isRead: true, readAt: new Date() },
    });

    return NextResponse.json({
      ok: true,
      conversations: report.referrals.map((r) => ({
        referralId: r.id,
        institutionName: r.institution.name,
        status: r.status,
        messages: r.messages.map((m) => ({
          id: m.id,
          senderType: m.senderType,
          senderName: m.senderType === "STAFF" ? (m.senderStaff?.name || "Staff") : m.senderType === "SYSTEM" ? "System" : "You",
          body: m.body,
          createdAt: m.createdAt.toISOString(),
        })),
      })),
    });
  } catch (err) {
    console.error("messages/list error", err);
    return NextResponse.json({ ok: false, message: "Could not load messages." }, { status: 500 });
  }
}
