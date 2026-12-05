import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staff-auth";
import { prisma } from "@/lib/prisma";
import { isValidCoordinates } from "@/lib/location-crypto";
import { readTrackingToken } from "@/lib/tracking-token";

type Point = { lat: number; lng: number };

function parsePoint(value: unknown): Point | null {
  const candidate = { lat: Number((value as Point)?.lat), lng: Number((value as Point)?.lng) };
  return isValidCoordinates(candidate) ? candidate : null;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const from = parsePoint(body?.from);
    const to = parsePoint(body?.to);
    if (!from || !to) {
      return NextResponse.json({ ok: false, message: "Valid from/to coordinates are required." }, { status: 400 });
    }

    const trackingToken = req.headers.get("x-tracking-token") || "";
    const tracking = readTrackingToken(trackingToken);
    const staff = await getStaffSession();
    if (!tracking && !staff) {
      return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
    }
    if (tracking) {
      const session = await prisma.trackingSession.findUnique({
        where: { id: tracking.sid },
        select: {
          reportId: true,
          survivorConsentAt: true,
          survivorSharingStoppedAt: true,
          responderSharingStoppedAt: true,
          expiresAt: true,
          response: { select: { status: true } },
        },
      });
      if (
        !session ||
        session.reportId !== tracking.rid ||
        !session.survivorConsentAt ||
        session.survivorSharingStoppedAt ||
        session.responderSharingStoppedAt ||
        !["RECEIVED", "ASSIGNED", "EN_ROUTE"].includes(session.response.status) ||
        session.expiresAt <= new Date()
      ) {
        return NextResponse.json({ ok: false, message: "Tracking session is not active." }, { status: 403 });
      }
    }

    // Coordinates stay in the POST body. They are not placed in client URLs,
    // browser history, analytics, or notifications.
    const base = (process.env.OSRM_BASE_URL || "https://router.project-osrm.org").replace(/\/$/, "");
    const url = `${base}/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson&steps=false`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let data: unknown;
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { "User-Agent": "YeneDerash-EmergencyPrototype/1.0" },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`routing_status_${res.status}`);
      data = await res.json();
    } catch (err) {
      console.error("OSRM routing unavailable", err);
      return NextResponse.json(
        { ok: false, message: "Routing service is unavailable right now. Showing last known locations without an ETA." },
        { status: 503 },
      );
    } finally {
      clearTimeout(timeout);
    }

    const route = (data as { routes?: Array<{ distance?: number; duration?: number; geometry?: { coordinates?: number[][] } }> }).routes?.[0];
    const coordinates = route?.geometry?.coordinates;
    if (
      !route ||
      typeof route.distance !== "number" ||
      typeof route.duration !== "number" ||
      !Array.isArray(coordinates) ||
      coordinates.length < 2
    ) {
      return NextResponse.json({ ok: false, message: "No route is available for these locations." }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      provider: "OSRM / OpenStreetMap",
      distanceMeters: Math.round(route.distance),
      durationSeconds: Math.round(route.duration),
      geometry: coordinates.map(([lng, lat]) => [lat, lng]),
    });
  } catch (err) {
    console.error("POST /api/emergency/route error", err);
    return NextResponse.json({ ok: false, message: "Could not calculate a route." }, { status: 500 });
  }
}
