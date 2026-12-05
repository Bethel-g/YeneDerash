import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staff-auth";
import { prisma } from "@/lib/prisma";
import { encryptCoords, isValidCoordinates } from "@/lib/location-crypto";
import { emitEmergencyEvent, notifySurvivor } from "@/lib/emergency";

const ALLOWED_DESTINATIONS = new Set(["SURVIVOR_LOCATION", "SAFE_STATION", "OTHER_SAFE_PLACE"]);

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getStaffSession();
    if (!session) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });

    const response = await prisma.emergencyResponse.findUnique({
      where: { id: params.id },
      include: {
        institution: true,
        assignments: { select: { staffId: true, status: true } },
        trackingSession: true,
      },
    });
    if (!response || response.institutionId !== session.user.institutionId) {
      return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
    }
    const accepted = response.assignments.find((assignment) => assignment.status === "ACCEPTED");
    if (accepted?.staffId !== session.user.id) {
      return NextResponse.json(
        { ok: false, message: "Only the assigned responder can set a safe destination." },
        { status: 403 },
      );
    }
    if (!response.trackingSession) {
      return NextResponse.json({ ok: false, message: "The survivor has not enabled tracking yet." }, { status: 409 });
    }

    const body = await req.json();
    const requested = String(body?.type || "SURVIVOR_LOCATION").toUpperCase();
    if (!ALLOWED_DESTINATIONS.has(requested)) {
      return NextResponse.json({ ok: false, message: "Invalid destination type." }, { status: 400 });
    }

    let label = "Survivor's shared location";
    let encrypted = "";
    let lat: number | null = null;
    let lng: number | null = null;

    if (requested === "SAFE_STATION") {
      if (response.institution.latitude == null || response.institution.longitude == null) {
        return NextResponse.json({ ok: false, message: "This station has no verified coordinates yet." }, { status: 400 });
      }
      label = response.institution.name;
      lat = response.institution.latitude;
      lng = response.institution.longitude;
      encrypted = encryptCoords({ lat, lng });
    } else if (requested === "OTHER_SAFE_PLACE") {
      const coords = { lat: Number(body?.lat), lng: Number(body?.lng) };
      if (!isValidCoordinates(coords)) {
        return NextResponse.json({ ok: false, message: "Valid coordinates are required for another safe place." }, { status: 400 });
      }
      label = String(body?.label || "").replace(/\u0000/g, "").trim().slice(0, 160) || "Approved safe place";
      lat = coords.lat;
      lng = coords.lng;
      encrypted = encryptCoords(coords);
    }

    const updated = await prisma.trackingSession.update({
      where: { id: response.trackingSession.id },
      data: {
        destinationType: requested as "SURVIVOR_LOCATION" | "SAFE_STATION" | "OTHER_SAFE_PLACE",
        destinationLabel: label,
        destinationEncrypted: encrypted,
        destinationSetBy: `${session.user.name} (STAFF)`,
        destinationApprovedAt: new Date(),
      },
    });

    await prisma.auditLog.create({
      data: {
        reportId: response.reportId,
        actorType: "STAFF",
        actorId: session.user.id,
        action: "SAFE_DESTINATION_APPROVED",
        details: `response=${response.id};destination=${requested}`,
      },
    });

    await notifySurvivor(response.reportId, response.referralId, {
      type: "SAFE_DESTINATION_UPDATED",
      title: "Safe destination updated",
      body: `Your responder updated the agreed safe destination to: ${label}. You can review it on the live tracking screen.`,
    });

    emitEmergencyEvent(
      { institutionId: response.institutionId, sessionId: updated.id },
      "tracking:destination",
      { sessionId: updated.id, destinationType: requested },
    );

    return NextResponse.json({
      ok: true,
      destination: { type: requested, label, latitude: lat, longitude: lng },
    });
  } catch (err) {
    console.error("POST /api/staff/emergency/[id]/destination error", err);
    return NextResponse.json({ ok: false, message: "Could not set the safe destination." }, { status: 500 });
  }
}
