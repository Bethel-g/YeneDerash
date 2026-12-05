import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStaffSession } from "@/lib/staff-auth";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getStaffSession();
    if (!session || session.user.role !== "ADMIN") return NextResponse.json({ ok: false, message: "Administrator access required." }, { status: 403 });
    const existing = await prisma.supportContact.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ ok: false, message: "Record not found." }, { status: 404 });
    const body = await req.json();
    const allowed = ["name","nameAm","nameOm","nameTi","category","description","number","contactType","isCallable","verificationStatus","verificationSource","verifiedAt","isDemo","active"] as const;
    const data: Record<string, unknown> = {};
    for (const key of allowed) if (Object.prototype.hasOwnProperty.call(body, key)) data[key] = body[key];
    if (typeof data.verifiedAt === "string") data.verifiedAt = new Date(data.verifiedAt);
    if (data.verificationStatus === "VERIFIED") {
      data.verifiedByStaffId = session.user.id;
      if (!data.verifiedAt) data.verifiedAt = new Date();
    }
    const contact = await prisma.supportContact.update({ where: { id: params.id }, data: data as never });
    await prisma.supportDirectoryAudit.create({
      data: { entityType: "CONTACT", entityId: contact.id, actorId: session.user.id, action: "UPDATE", details: JSON.stringify(body) },
    });
    return NextResponse.json({ ok: true, contact });
  } catch (err) {
    console.error("PATCH /api/support/contacts/[id] error", err);
    return NextResponse.json({ ok: false, message: "Could not update the contact." }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getStaffSession();
    if (!session || session.user.role !== "ADMIN") return NextResponse.json({ ok: false, message: "Administrator access required." }, { status: 403 });
    const existing = await prisma.supportContact.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ ok: false, message: "Record not found." }, { status: 404 });
    await prisma.supportContact.update({ where: { id: params.id }, data: { active: false } });
    await prisma.supportDirectoryAudit.create({
      data: { entityType: "CONTACT", entityId: params.id, actorId: session.user.id, action: "REMOVE", details: "Marked inactive" },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/support/contacts/[id] error", err);
    return NextResponse.json({ ok: false, message: "Could not remove the contact." }, { status: 500 });
  }
}
