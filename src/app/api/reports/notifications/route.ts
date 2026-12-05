import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCode } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const reference = String(body?.reference || "").trim().toUpperCase();
    const code = String(body?.code || "").trim().toUpperCase();
    if (!reference || !code) return NextResponse.json({ ok: false, message: "Missing reference or code." }, { status: 400 });

    const report = await prisma.report.findUnique({ where: { reference } });
    if (!report || !verifyCode(code, report.verificationCodeHash)) {
      return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
    }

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
    });
  } catch (err) {
    console.error("reports/notifications error", err);
    return NextResponse.json({ ok: false, message: "Could not load notifications." }, { status: 500 });
  }
}
