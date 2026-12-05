import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getStaffSession } from "@/lib/staff-auth";

const contactSchema = z.object({
  name: z.string().trim().min(1).max(160),
  nameAm: z.string().trim().max(160).optional().default(""),
  nameOm: z.string().trim().max(160).optional().default(""),
  nameTi: z.string().trim().max(160).optional().default(""),
  category: z.string().trim().max(100).optional().default("OTHER"),
  description: z.string().trim().max(1000).optional().default(""),
  number: z.string().trim().min(1).max(60),
  contactType: z.enum(["PHONE", "USSD", "OTHER"]).optional().default("PHONE"),
  isCallable: z.boolean().optional().default(false),
  verificationStatus: z.enum(["PENDING_VERIFICATION", "VERIFIED", "REJECTED", "NEEDS_UPDATING"]).optional(),
  verificationSource: z.string().trim().max(500).optional().default(""),
  verifiedAt: z.string().datetime().nullable().optional(),
  isDemo: z.boolean().optional().default(false),
  active: z.boolean().optional().default(true),
});

export async function POST(req: Request) {
  try {
    const session = await getStaffSession();
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ ok: false, message: "Administrator access required." }, { status: 403 });
    }
    const parsed = contactSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ ok: false, message: "Please check the contact information." }, { status: 400 });
    const data = parsed.data;
    const contact = await prisma.supportContact.create({
      data: {
        ...data,
        verifiedAt: data.verifiedAt ? new Date(data.verifiedAt) : null,
        verifiedByStaffId: data.verificationStatus === "VERIFIED" ? session.user.id : null,
      },
    });
    await prisma.supportDirectoryAudit.create({
      data: { entityType: "CONTACT", entityId: contact.id, actorId: session.user.id, action: "CREATE", details: JSON.stringify({ name: contact.name }) },
    });
    return NextResponse.json({ ok: true, contact }, { status: 201 });
  } catch (err) {
    console.error("POST /api/support/contacts error", err);
    return NextResponse.json({ ok: false, message: "Could not add the contact." }, { status: 500 });
  }
}
