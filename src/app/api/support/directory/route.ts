import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStaffSession } from "@/lib/staff-auth";
import { z } from "zod";

const facilitySchema = z.object({
  name: z.string().trim().min(1).max(160),
  nameAm: z.string().trim().max(160).optional().default(""),
  nameOm: z.string().trim().max(160).optional().default(""),
  nameTi: z.string().trim().max(160).optional().default(""),
  category: z.enum(["POLICE", "ONE_STOP_CENTER", "HOSPITAL", "LEGAL", "MEDICAL", "OTHER"]),
  description: z.string().trim().max(2000).optional().default(""),
  region: z.string().trim().max(100).optional().default(""),
  city: z.string().trim().max(100).optional().default(""),
  area: z.string().trim().max(100).optional().default(""),
  address: z.string().trim().max(300).optional().default(""),
  latitude: z.number().finite().min(-90).max(90).nullable().optional(),
  longitude: z.number().finite().min(-180).max(180).nullable().optional(),
  phone: z.string().trim().max(60).optional().default(""),
  phoneCallable: z.boolean().optional().default(false),
  operatingHours: z.string().trim().max(500).optional().default(""),
  verificationStatus: z.enum(["PENDING_VERIFICATION", "VERIFIED", "REJECTED", "NEEDS_UPDATING"]).optional(),
  verificationSource: z.string().trim().max(500).optional().default(""),
  verifiedAt: z.string().datetime().nullable().optional(),
  isDemo: z.boolean().optional().default(false),
  active: z.boolean().optional().default(true),
  services: z.array(z.unknown()).optional().default([]),
});

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const city = url.searchParams.get("city")?.trim();
    const region = url.searchParams.get("region")?.trim();
    const area = url.searchParams.get("area")?.trim();
    const category = url.searchParams.get("category")?.trim();
    const lat = url.searchParams.get("lat");
    const lng = url.searchParams.get("lng");
    const userLat = lat ? Number(lat) : null;
    const userLng = lng ? Number(lng) : null;

    const facilities = await prisma.supportFacility.findMany({
      where: {
        active: true,
        verificationStatus: { not: "REJECTED" },
        ...(city ? { city: { contains: city, mode: "insensitive" } } : {}),
        ...(region ? { region: { contains: region, mode: "insensitive" } } : {}),
        ...(area ? { area: { contains: area, mode: "insensitive" } } : {}),
        ...(category ? { category: category as "POLICE" | "ONE_STOP_CENTER" | "HOSPITAL" | "LEGAL" | "MEDICAL" | "OTHER" } : {}),
      },
      orderBy: [{ verificationStatus: "asc" }, { name: "asc" }],
    });

    const contacts = await prisma.supportContact.findMany({
      where: { active: true, verificationStatus: { not: "REJECTED" } },
      orderBy: [{ name: "asc" }],
    });

    const mappedFacilities = facilities.map((facility) => {
      const distance = userLat !== null && userLng !== null &&
        facility.latitude !== null && facility.longitude !== null
        ? haversineKm(userLat, userLng, facility.latitude, facility.longitude)
        : null;
      return { ...facility, distanceKm: distance };
    });
    if (userLat !== null && userLng !== null) {
      mappedFacilities.sort((a, b) => {
        if (a.distanceKm === null) return 1;
        if (b.distanceKm === null) return -1;
        return a.distanceKm - b.distanceKm;
      });
    }

    return NextResponse.json({ ok: true, facilities: mappedFacilities, contacts });
  } catch (err) {
    console.error("GET /api/support/directory error", err);
    return NextResponse.json({ ok: false, message: "Could not load the support directory." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getStaffSession();
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ ok: false, message: "Administrator access required." }, { status: 403 });
    }
    const body = await req.json();
    const parsed = facilitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, message: "Please check the directory information." }, { status: 400 });
    }
    const data = parsed.data;
    const facility = await prisma.supportFacility.create({
      data: {
        name: data.name,
        nameAm: data.nameAm,
        nameOm: data.nameOm,
        nameTi: data.nameTi,
        category: data.category,
        description: data.description,
        region: data.region,
        city: data.city,
        area: data.area,
        address: data.address,
        latitude: data.latitude,
        longitude: data.longitude,
        phone: data.phone,
        phoneCallable: data.phoneCallable,
        operatingHours: data.operatingHours,
        verificationStatus: data.verificationStatus,
        verificationSource: data.verificationSource,
        isDemo: data.isDemo,
        active: data.active,
        services: data.services as never,
        verifiedAt: data.verifiedAt ? new Date(data.verifiedAt) : null,
        verifiedByStaffId: data.verificationStatus === "VERIFIED" ? session.user.id : null,
      },
    });
    await prisma.supportDirectoryAudit.create({
      data: { entityType: "FACILITY", entityId: facility.id, actorId: session.user.id, action: "CREATE", details: JSON.stringify({ name: facility.name }) },
    });
    return NextResponse.json({ ok: true, facility }, { status: 201 });
  } catch (err) {
    console.error("POST /api/support/directory error", err);
    return NextResponse.json({ ok: false, message: "Could not add the directory record." }, { status: 500 });
  }
}
