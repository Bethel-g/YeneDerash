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

    const full = await prisma.report.findUnique({
      where: { id: report.id },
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
    if (!full) return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });

    // mark staff/system messages as read by survivor
    const referralIds = full.referrals.map((r) => r.id);
    await prisma.caseMessage.updateMany({
      where: { referralId: { in: referralIds }, senderType: { in: ["STAFF", "SYSTEM"] }, readBySurvivorAt: null },
      data: { readBySurvivorAt: new Date() },
    });
    await prisma.notification.updateMany({
      where: { reportId: full.id, audience: "SURVIVOR", isRead: false },
      data: { isRead: true, readAt: new Date() },
    });

    return NextResponse.json({
      ok: true,
      conversations: full.referrals.map((r) => ({
        referralId: r.id,
        institutionName: r.institution.name,
        status: r.status,
        conversationStatus: r.conversationStatus,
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
