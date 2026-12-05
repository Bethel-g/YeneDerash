import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStaffSession } from "@/lib/staff-auth";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getStaffSession();
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ ok: false, message: "Administrator access required." }, { status: 403 });
    }
    const body = await req.json();
    const existing = await prisma.supportFacility.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ ok: false, message: "Record not found." }, { status: 404 });
    const allowed = [
      "name", "nameAm", "nameOm", "nameTi", "category", "description", "region", "city", "area",
      "address", "latitude", "longitude", "phone", "phoneCallable", "operatingHours",
      "verificationStatus", "verificationSource", "verifiedAt", "isDemo", "active", "services",
    ] as const;
    const data: Record<string, unknown> = {};
    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(body, key)) data[key] = body[key];
    }
    if (typeof data.verifiedAt === "string") data.verifiedAt = new Date(data.verifiedAt);
    if (data.verificationStatus === "VERIFIED") {
      data.verifiedByStaffId = session.user.id;
      if (!data.verifiedAt) data.verifiedAt = new Date();
    }
    const facility = await prisma.supportFacility.update({ where: { id: params.id }, data: data as never });
    await prisma.supportDirectoryAudit.create({
      data: { entityType: "FACILITY", entityId: facility.id, actorId: session.user.id, action: "UPDATE", details: JSON.stringify(body) },
    });
    return NextResponse.json({ ok: true, facility });
  } catch (err) {
    console.error("PATCH /api/support/directory/[id] error", err);
    return NextResponse.json({ ok: false, message: "Could not update the directory record." }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getStaffSession();
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ ok: false, message: "Administrator access required." }, { status: 403 });
    }
    const existing = await prisma.supportFacility.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ ok: false, message: "Record not found." }, { status: 404 });
    await prisma.supportFacility.update({ where: { id: params.id }, data: { active: false } });
    await prisma.supportDirectoryAudit.create({
      data: { entityType: "FACILITY", entityId: params.id, actorId: session.user.id, action: "REMOVE", details: "Marked inactive" },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/support/directory/[id] error", err);
    return NextResponse.json({ ok: false, message: "Could not remove the directory record." }, { status: 500 });
  }
}
