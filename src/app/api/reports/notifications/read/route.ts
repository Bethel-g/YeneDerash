import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySurvivorAccess } from "@/lib/access-guard";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const access = await verifySurvivorAccess(body?.reference, body?.code);
    if (!access.ok) {
      return NextResponse.json(
        { ok: false, message: "Not found." },
        { status: access.reason === "rate_limited" ? 429 : 404 },
      );
    }

    await prisma.notification.updateMany({
      where: {
        audience: "SURVIVOR",
        reportId: access.report.id,
        isRead: false,
      },
      data: { isRead: true, readAt: new Date() },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("notifications/read error", err);
    return NextResponse.json({ ok: false, message: "Could not update notifications." }, { status: 500 });
  }
}
