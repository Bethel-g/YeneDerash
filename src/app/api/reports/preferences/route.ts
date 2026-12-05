import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySurvivorAccess } from "@/lib/access-guard";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const access = await verifySurvivorAccess(body?.reference, body?.code);
    if (!access.ok) return NextResponse.json({ ok: false, message: "Not found." }, { status: access.reason === "rate_limited" ? 429 : 404 });

    const notificationsEnabled = typeof body?.notificationsEnabled === "boolean" ? body.notificationsEnabled : access.report.notificationsEnabled;
    // SMS/email are never enabled without explicit safe opt-in; in this prototype they remain unavailable.
    await prisma.report.update({
      where: { id: access.report.id },
      data: {
        notificationsEnabled,
        smsOptIn: false,
        smsSafe: false,
        emailOptIn: false,
        emailSafe: false,
        preferredChannel: "IN_APP",
      },
    });

    await prisma.auditLog.create({
      data: { reportId: access.report.id, actorType: "SURVIVOR", action: "NOTIFICATION_PREFERENCES_UPDATED", details: `notificationsEnabled=${notificationsEnabled}` },
    });

    return NextResponse.json({ ok: true, notificationsEnabled, preferredChannel: "IN_APP" });
  } catch (err) {
    console.error("preferences error", err);
    return NextResponse.json({ ok: false, message: "Could not update preferences." }, { status: 500 });
  }
}
