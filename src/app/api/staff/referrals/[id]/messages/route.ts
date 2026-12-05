import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staff-auth";
import { prisma } from "@/lib/prisma";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });

  const referral = await prisma.referral.findUnique({
    where: { id: params.id },
    include: { messages: { orderBy: { createdAt: "asc" }, include: { senderStaff: { select: { name: true } } } } },
  });
  if (!referral || referral.institutionId !== session.user.institutionId) {
    return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
  }

  // Mark survivor-sent messages as read by staff
  await prisma.caseMessage.updateMany({
    where: { referralId: referral.id, senderType: "SURVIVOR", readByStaffAt: null },
    data: { readByStaffAt: new Date() },
  });

  return NextResponse.json({
    ok: true,
    messages: referral.messages.map((m) => ({
      id: m.id,
      senderType: m.senderType,
      senderName: m.senderType === "STAFF" ? (m.senderStaff?.name || "Staff") : m.senderType === "SYSTEM" ? "System" : "Survivor",
      body: m.body,
      createdAt: m.createdAt.toISOString(),
    })),
  });
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const text = String(body?.body || "").trim().slice(0, 2000);
  if (!text) return NextResponse.json({ ok: false, message: "Message is required." }, { status: 400 });

  const referral = await prisma.referral.findUnique({
    where: { id: params.id },
    include: { institution: true, report: { select: { notificationsEnabled: true } } },
  });
  if (!referral || referral.institutionId !== session.user.institutionId) {
    return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
  }

  const msg = await prisma.$transaction(async (tx) => {
    // Auto-assign on first staff reply if not assigned
    if (!referral.assignedStaffId) {
      await tx.referral.update({
        where: { id: referral.id },
        data: {
          assignedStaffId: session.user.id,
          assignedAt: new Date(),
          conversationStatus: "WAITING_FOR_SURVIVOR",
        },
      });
    } else {
      await tx.referral.update({
        where: { id: referral.id },
        data: { conversationStatus: "WAITING_FOR_SURVIVOR" },
      });
    }

    const created = await tx.caseMessage.create({
      data: {
        referralId: referral.id,
        senderType: "STAFF",
        senderStaffId: session.user.id,
        body: text,
        readByStaffAt: new Date(),
      },
    });

    // Notify survivor only when they have enabled in-app notifications.
    if (referral.report.notificationsEnabled) {
      await tx.notification.create({
        data: {
          audience: "SURVIVOR",
          channel: "IN_APP",
          type: "NEW_MESSAGE",
          title: "New message",
          body: `${referral.institution.name} sent you a message. Open tracking to read it.`,
          reportId: referral.reportId,
          referralId: referral.id,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        reportId: referral.reportId,
        actorType: "STAFF",
        actorId: session.user.id,
        action: "STAFF_MESSAGE_SENT",
        details: `referral=${referral.id}`,
      },
    });

    return created;
  });

  return NextResponse.json({ ok: true, message: { id: msg.id, createdAt: msg.createdAt.toISOString() } }, { status: 201 });
}
