import { NextResponse } from "next/server";
import { verifySurvivorAccess } from "@/lib/access-guard";
import { prisma } from "@/lib/prisma";
import { encryptCoords, isValidCoordinates } from "@/lib/location-crypto";
import { createTrackingToken } from "@/lib/tracking-token";
import {
  EMERGENCY_STATUS_LABELS,
  buildTrackingWindow,
  emitEmergencyEvent,
  notifySupervisors,
} from "@/lib/emergency";
import { serializeEmergencyResponse } from "@/lib/emergency-serialize";

const ALLOWED_DESTINATIONS = new Set(["SURVIVOR_LOCATION", "SAFE_STATION", "OTHER_SAFE_PLACE"]);

function cleanText(value: unknown, max: number): string {
  return String(value ?? "").replace(/\u0000/g, "").trim().slice(0, max);
}

type DestinationInput = {
  destinationType?: unknown;
  destinationLabel?: unknown;
  destinationLat?: unknown;
  destinationLng?: unknown;
};

function resolveDestination(institution: { latitude: number | null; longitude: number | null; name: string }, body: DestinationInput) {
  const requested = String(body.destinationType || "SURVIVOR_LOCATION").toUpperCase();
  const type = ALLOWED_DESTINATIONS.has(requested)
    ? (requested as "SURVIVOR_LOCATION" | "SAFE_STATION" | "OTHER_SAFE_PLACE")
    : "SURVIVOR_LOCATION";

  if (type === "SURVIVOR_LOCATION") {
    return { type, label: "Survivor's shared location", encrypted: "", coordinates: null };
  }

  if (type === "SAFE_STATION") {
    if (institution.latitude == null || institution.longitude == null) return null;
    const coordinates = { lat: institution.latitude, lng: institution.longitude };
    return {
      type,
      label: institution.name,
      encrypted: encryptCoords(coordinates),
      coordinates,
    };
  }

  const coordinates = { lat: Number(body.destinationLat), lng: Number(body.destinationLng) };
  if (!isValidCoordinates(coordinates)) return null;
  return {
    type,
    label: cleanText(body.destinationLabel, 160) || "Other safe place",
    encrypted: encryptCoords(coordinates),
    coordinates,
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const access = await verifySurvivorAccess(body?.reference, body?.code);
    if (!access.ok) {
      const status = access.reason === "rate_limited" ? 429 : 404;
      return NextResponse.json(
        { ok: false, message: status === 429 ? "Too many attempts. Please wait and try again." : "Not found." },
        { status },
      );
    }

    const referralId = String(body?.referralId || "").trim();
    const action = String(body?.action || "").trim();
    const referral = access.report.referrals.find((item) => item.id === referralId);
    if (!referral) return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });

    let response = await prisma.emergencyResponse.findUnique({
      where: { referralId: referral.id },
      include: { institution: true, trackingSession: { include: { locations: true } } },
    });

    // Older urgent reports may predate the response workflow. Create one lazily.
    if (!response) {
      if (!access.report.isUrgent) {
        return NextResponse.json({ ok: false, message: "Emergency tracking is not available for this report." }, { status: 400 });
      }
      const created = await prisma.emergencyResponse.create({
        data: {
          reportId: access.report.id,
          referralId: referral.id,
          institutionId: referral.institutionId,
          statusHistory: {
            create: { status: "RECEIVED", note: "Urgent report received.", actorType: "SURVIVOR" },
          },
        },
      });
      response = await prisma.emergencyResponse.findUnique({
        where: { id: created.id },
        include: { institution: true, trackingSession: { include: { locations: true } } },
      });
    }
    if (!response) return NextResponse.json({ ok: false, message: "Could not start tracking." }, { status: 500 });

    if (action === "stop") {
      if (!response.trackingSession) {
        return NextResponse.json({ ok: false, message: "Location sharing is not active." }, { status: 400 });
      }
      const stoppedAt = new Date();
      const reason = cleanText(body?.reason, 300) || "Survivor stopped sharing";
      await prisma.$transaction(async (tx) => {
        await tx.trackingSession.update({
          where: { id: response.trackingSession!.id },
          data: {
            survivorSharingStoppedAt: stoppedAt,
            responderSharingStoppedAt: stoppedAt,
            survivorStopReason: reason,
          },
        });
        await tx.trackingLocation.deleteMany({
          where: { sessionId: response.trackingSession!.id },
        });
        await tx.locationAccessLog.create({
          data: {
            sessionId: response.trackingSession!.id,
            actorType: "SURVIVOR",
            action: "SHARING_STOPPED",
            details: "Survivor ended live location sharing.",
          },
        });
        await tx.auditLog.create({
          data: {
            reportId: access.report.id,
            actorType: "SURVIVOR",
            action: "LOCATION_SHARING_STOPPED",
            details: `response=${response.id}`,
          },
        });
      });

      const accepted = await prisma.emergencyAssignment.findFirst({
        where: { responseId: response.id, status: "ACCEPTED" },
        select: { staffId: true },
      });
      const staffIds = (
        await prisma.staffUser.findMany({
          where: {
            institutionId: response.institutionId,
            active: true,
            OR: [{ role: "ADMIN" }, ...(accepted ? [{ id: accepted.staffId }] : [])],
          },
          select: { id: true },
        })
      ).map((staff) => staff.id);
      if (staffIds.length > 0) {
        await prisma.notification.createMany({
          data: staffIds.map((staffId) => ({
            audience: "STAFF" as const,
            channel: "IN_APP" as const,
            type: "SURVIVOR_LOCATION_STOPPED",
            title: "Survivor stopped live location sharing",
            body: "The survivor ended live location sharing. Shared location points have been deleted. Use secure messages for coordination.",
            reportId: access.report.id,
            referralId: referral.id,
            institutionId: response.institutionId,
            staffUserId: staffId,
          })),
        });
      }

      emitEmergencyEvent({ institutionId: response.institutionId, sessionId: response.trackingSession.id }, "tracking:stopped", {
        sessionId: response.trackingSession.id,
        stoppedAt: stoppedAt.toISOString(),
      });

      return NextResponse.json({
        ok: true,
        stoppedAt: stoppedAt.toISOString(),
        message: "Location sharing stopped. Shared location points have been deleted.",
      });
    }

    if (action === "destination") {
      if (!response.trackingSession) {
        return NextResponse.json({ ok: false, message: "Start location sharing before choosing a destination." }, { status: 400 });
      }
      const destination = resolveDestination(response.institution, body);
      if (!destination) return NextResponse.json({ ok: false, message: "Choose a valid safe destination." }, { status: 400 });

      const updated = await prisma.trackingSession.update({
        where: { id: response.trackingSession.id },
        data: {
          destinationType: destination.type,
          destinationLabel: destination.label,
          destinationEncrypted: destination.encrypted,
          destinationSetBy: "SURVIVOR",
          destinationApprovedAt: null,
        },
      });
      await prisma.auditLog.create({
        data: {
          reportId: access.report.id,
          actorType: "SURVIVOR",
          action: "SAFE_DESTINATION_SELECTED",
          details: `response=${response.id};destination=${destination.type}`,
        },
      });
      emitEmergencyEvent({ institutionId: response.institutionId, sessionId: updated.id }, "tracking:destination", {
        sessionId: updated.id,
        destinationType: destination.type,
      });

      return NextResponse.json({
        ok: true,
        destination: {
          type: destination.type,
          label: destination.label,
          latitude: destination.coordinates?.lat ?? null,
          longitude: destination.coordinates?.lng ?? null,
        },
      });
    }

    // action === "start"
    if (action !== "start") {
      return NextResponse.json({ ok: false, message: "Invalid action." }, { status: 400 });
    }
    if (body?.consent !== true) {
      return NextResponse.json({ ok: false, message: "Explicit consent is required before location sharing can start." }, { status: 400 });
    }
    if (["ARRIVED", "IN_PROGRESS", "CLOSED", "CANCELLED"].includes(response.status)) {
      return NextResponse.json({ ok: false, message: "Live location sharing has ended for this response." }, { status: 409 });
    }

    const destination = resolveDestination(response.institution, body);
    if (!destination) return NextResponse.json({ ok: false, message: "Choose a valid safe destination." }, { status: 400 });

    const now = new Date();
    const { expiresAt, retentionUntil } = buildTrackingWindow(now);

    const session = await prisma.$transaction(async (tx) => {
      const updatedSession = await tx.trackingSession.upsert({
        where: { responseId: response.id },
        create: {
          responseId: response.id,
          reportId: access.report.id,
          referralId: referral.id,
          survivorConsentAt: now,
          expiresAt,
          retentionUntil,
          destinationType: destination.type,
          destinationLabel: destination.label,
          destinationEncrypted: destination.encrypted,
          destinationSetBy: "SURVIVOR",
        },
        update: {
          survivorConsentAt: now,
          survivorSharingStoppedAt: null,
          survivorStopReason: "",
          responderSharingStartedAt: null,
          responderSharingStoppedAt: null,
          lastSurvivorAt: null,
          lastResponderAt: null,
          expiresAt,
          retentionUntil,
          destinationType: destination.type,
          destinationLabel: destination.label,
          destinationEncrypted: destination.encrypted,
          destinationSetBy: "SURVIVOR",
          destinationApprovedAt: null,
        },
      });
      await tx.trackingLocation.deleteMany({ where: { sessionId: updatedSession.id } });
      return updatedSession;
    });

    await prisma.$transaction(async (tx) => {
      await tx.locationAccessLog.create({
        data: {
          sessionId: session.id,
          actorType: "SURVIVOR",
          action: "CONSENT_GRANTED",
          details: `destination=${destination.type}`,
        },
      });
      await tx.auditLog.create({
        data: {
          reportId: access.report.id,
          actorType: "SURVIVOR",
          action: "LOCATION_CONSENT_GRANTED",
          details: `response=${response.id};destination=${destination.type};expires=${expiresAt.toISOString()}`,
        },
      });
    });

    await notifySupervisors(response.institutionId, {
      type: "SURVIVOR_LOCATION_SHARED",
      title: "Survivor consented to live location sharing",
      body: "An urgent case survivor has consented to share live location. Open the emergency response dashboard.",
      reportId: access.report.id,
      referralId: referral.id,
    });

    const accepted = await prisma.emergencyAssignment.findFirst({
      where: { responseId: response.id, status: "ACCEPTED" },
      select: { staffId: true },
    });
    if (accepted) {
      await prisma.notification.create({
        data: {
          audience: "STAFF",
          channel: "IN_APP",
          type: "SURVIVOR_LOCATION_SHARED",
          title: "Survivor consented to live location sharing",
          body: "The survivor you are assigned to has consented to share live location. Open live tracking.",
          reportId: access.report.id,
          referralId: referral.id,
          institutionId: response.institutionId,
          staffUserId: accepted.staffId,
        },
      });
    }

    emitEmergencyEvent(
      { institutionId: response.institutionId, sessionId: session.id },
      "tracking:started",
      { sessionId: session.id, responseId: response.id },
    );

    const refreshed = await prisma.emergencyResponse.findUnique({
      where: { id: response.id },
      include: {
        institution: true,
        referral: true,
        report: { select: { reference: true } },
        statusHistory: { orderBy: { createdAt: "asc" } },
        assignments: { include: { staff: { select: { id: true, name: true, role: true } } } },
        trackingSession: { include: { locations: true } },
      },
    });

    const trackingToken = createTrackingToken(session.id, access.report.id, session.expiresAt);

    return NextResponse.json({
      ok: true,
      trackingToken,
      response: refreshed
        ? serializeEmergencyResponse(
            refreshed,
            { includeSurvivorLocation: true, includeResponderLocation: true },
            EMERGENCY_STATUS_LABELS[refreshed.status],
          )
        : null,
    }, { status: 201 });
  } catch (err) {
    console.error("POST /api/reports/emergency/consent error", err);
    return NextResponse.json({ ok: false, message: "Could not update location sharing." }, { status: 500 });
  }
}
