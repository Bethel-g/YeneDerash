import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getStaffSession } from "@/lib/staff-auth";

const educationUpdateSchema = z.object({
  category: z
    .enum([
      "UNDERSTANDING_GBV",
      "TYPES_AND_SIGNS",
      "PROTECTION_AND_SAFETY",
      "PREVENTION",
      "REPORTING",
      "SUPPORTING_SURVIVORS",
      "ETHIOPIA_RESOURCES",
    ])
    .optional(),
  resourceType: z.enum(["ARTICLE", "VIDEO", "EXTERNAL_LINK", "ILLUSTRATION"]).optional(),
  status: z.enum(["DRAFT", "IN_REVIEW", "PUBLISHED", "ARCHIVED"]).optional(),
  titleEn: z.string().trim().min(2).max(200).optional(),
  titleAm: z.string().trim().max(200).optional(),
  summaryEn: z.string().trim().max(800).optional(),
  summaryAm: z.string().trim().max(800).optional(),
  contentEn: z.string().trim().max(15000).optional(),
  contentAm: z.string().trim().max(15000).optional(),
  imageUrl: z.string().trim().max(1000).optional(),
  videoUrl: z.string().trim().max(1000).optional(),
  externalUrl: z.string().trim().max(1000).optional(),
  isMedicalOrLegalDisclaimer: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getStaffSession();
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ ok: false, message: "Admin access required." }, { status: 403 });
    }

    const { id } = await params;
    const existing = await prisma.educationalResource.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ ok: false, message: "Educational resource not found." }, { status: 404 });
    }

    const body = await req.json();
    const parsed = educationUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: "Invalid update fields.", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const item = await prisma.educationalResource.update({
      where: { id },
      data: {
        ...data,
        ...(data.status === "PUBLISHED" && !existing.publishedAt ? { publishedAt: new Date() } : {}),
        ...(data.status === "PUBLISHED" || data.status === "IN_REVIEW"
          ? { reviewedByStaffId: session.user.id }
          : {}),
      },
    });

    return NextResponse.json({ ok: true, item });
  } catch (err) {
    console.error("PATCH /api/education/[id] error", err);
    return NextResponse.json({ ok: false, message: "Could not update educational resource." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getStaffSession();
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ ok: false, message: "Admin access required." }, { status: 403 });
    }

    const { id } = await params;
    await prisma.educationalResource.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/education/[id] error", err);
    return NextResponse.json({ ok: false, message: "Could not delete educational resource." }, { status: 500 });
  }
}
