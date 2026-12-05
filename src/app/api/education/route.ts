import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getStaffSession } from "@/lib/staff-auth";

const educationCreateSchema = z.object({
  category: z.enum([
    "UNDERSTANDING_GBV",
    "TYPES_AND_SIGNS",
    "PROTECTION_AND_SAFETY",
    "PREVENTION",
    "REPORTING",
    "SUPPORTING_SURVIVORS",
    "ETHIOPIA_RESOURCES",
  ]),
  resourceType: z.enum(["ARTICLE", "VIDEO", "EXTERNAL_LINK", "ILLUSTRATION"]).optional().default("ARTICLE"),
  status: z.enum(["DRAFT", "IN_REVIEW", "PUBLISHED", "ARCHIVED"]).optional().default("DRAFT"),
  titleEn: z.string().trim().min(2).max(200),
  titleAm: z.string().trim().max(200).optional().default(""),
  summaryEn: z.string().trim().max(800).optional().default(""),
  summaryAm: z.string().trim().max(800).optional().default(""),
  contentEn: z.string().trim().max(15000).optional().default(""),
  contentAm: z.string().trim().max(15000).optional().default(""),
  imageUrl: z.string().trim().max(1000).optional().default(""),
  videoUrl: z.string().trim().max(1000).optional().default(""),
  externalUrl: z.string().trim().max(1000).optional().default(""),
  isMedicalOrLegalDisclaimer: z.boolean().optional().default(true),
});

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const category = url.searchParams.get("category")?.trim();
    const query = url.searchParams.get("q")?.trim();
    const includeAll = url.searchParams.get("includeAll") === "true";

    let allowAll = false;
    if (includeAll) {
      const session = await getStaffSession();
      if (session && (session.user.role === "ADMIN" || session.user.role === "STAFF")) {
        allowAll = true;
      }
    }

    const items = await prisma.educationalResource.findMany({
      where: {
        ...(allowAll ? {} : { status: "PUBLISHED" }),
        ...(category ? { category: category as "UNDERSTANDING_GBV" } : {}),
        ...(query
          ? {
              OR: [
                { titleEn: { contains: query, mode: "insensitive" } },
                { titleAm: { contains: query, mode: "insensitive" } },
                { summaryEn: { contains: query, mode: "insensitive" } },
                { summaryAm: { contains: query, mode: "insensitive" } },
                { contentEn: { contains: query, mode: "insensitive" } },
                { contentAm: { contains: query, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
    });

    return NextResponse.json({ ok: true, items });
  } catch (err) {
    console.error("GET /api/education error", err);
    return NextResponse.json({ ok: false, message: "Could not load educational resources." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getStaffSession();
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ ok: false, message: "Admin access required." }, { status: 403 });
    }

    const body = await req.json();
    const parsed = educationCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: "Invalid educational resource fields.", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const item = await prisma.educationalResource.create({
      data: {
        category: data.category,
        resourceType: data.resourceType,
        status: data.status,
        titleEn: data.titleEn,
        titleAm: data.titleAm,
        summaryEn: data.summaryEn,
        summaryAm: data.summaryAm,
        contentEn: data.contentEn,
        contentAm: data.contentAm,
        imageUrl: data.imageUrl,
        videoUrl: data.videoUrl,
        externalUrl: data.externalUrl,
        isMedicalOrLegalDisclaimer: data.isMedicalOrLegalDisclaimer,
        createdByStaffId: session.user.id,
        reviewedByStaffId: data.status === "PUBLISHED" ? session.user.id : null,
        publishedAt: data.status === "PUBLISHED" ? new Date() : null,
      },
    });

    return NextResponse.json({ ok: true, item }, { status: 201 });
  } catch (err) {
    console.error("POST /api/education error", err);
    return NextResponse.json({ ok: false, message: "Could not create educational resource." }, { status: 500 });
  }
}
