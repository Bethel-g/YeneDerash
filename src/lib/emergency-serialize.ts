import type {
  EmergencyAssignment,
  EmergencyResponse,
  EmergencyResponseStatus,
  EmergencyStatusEvent,
  Institution,
  LocationAccessLog,
  Referral,
  Report,
  StaffUser,
  TrackingDestinationType,
  TrackingLocation,
  TrackingSession,
} from "@prisma/client";
import { decryptCoords } from "./location-crypto";
import { trackingSessionExpired } from "./emergency";

export type SerializedLocation = {
  lat: number;
  lng: number;
  accuracy: number | null;
  heading: number | null;
  speed: number | null;
  capturedAt: string;
  receivedAt: string;
};

export function serializeLocation(location: TrackingLocation | null | undefined): SerializedLocation | null {
  if (!location) return null;
  const coords = decryptCoords(location.encryptedPayload);
  if (!coords) return null;
  return {
    lat: coords.lat,
    lng: coords.lng,
    accuracy: location.accuracy,
    heading: location.heading,
    speed: location.speed,
    capturedAt: location.capturedAt.toISOString(),
    receivedAt: location.receivedAt.toISOString(),
  };
}

type AssignmentWithStaff = EmergencyAssignment & { staff: Pick<StaffUser, "id" | "name" | "role"> };

type TrackingWithLocations = TrackingSession & {
  locations: TrackingLocation[];
  accessLogs?: LocationAccessLog[];
};

type ResponseForSerialization = EmergencyResponse & {
  institution: Institution;
  referral: Referral;
  report?: Pick<Report, "reference">;
  statusHistory?: EmergencyStatusEvent[];
  assignments?: AssignmentWithStaff[];
  trackingSession?: TrackingWithLocations | null;
};

export type SerializedTracking = {
  sessionId: string;
  consentAt: string | null;
  survivorSharingStoppedAt: string | null;
  survivorStopReason: string;
  responderSharingStartedAt: string | null;
  responderSharingStoppedAt: string | null;
  expiresAt: string;
  expired: boolean;
  retentionUntil: string;
  destination: {
    type: TrackingDestinationType;
    label: string;
    latitude: number | null;
    longitude: number | null;
    approvedAt: string | null;
    setBy: string;
  };
  survivorLocation: SerializedLocation | null;
  responderLocation: SerializedLocation | null;
  lastSurvivorAt: string | null;
  lastResponderAt: string | null;
};

export function serializeTracking(
  session: TrackingWithLocations | null | undefined,
  options: { includeSurvivorLocation: boolean; includeResponderLocation: boolean; includeDestination?: boolean },
): SerializedTracking | null {
  if (!session) return null;
  const survivorRow = session.locations.find((location) => location.party === "SURVIVOR");
  const responderRow = session.locations.find((location) => location.party === "RESPONDER");
  const destination = decryptCoords(session.destinationEncrypted);
  const sharingEnded =
    trackingSessionExpired(session.expiresAt) ||
    Boolean(session.survivorSharingStoppedAt) ||
    Boolean(session.responderSharingStoppedAt);

  return {
    sessionId: session.id,
    consentAt: session.survivorConsentAt?.toISOString() ?? null,
    survivorSharingStoppedAt: session.survivorSharingStoppedAt?.toISOString() ?? null,
    survivorStopReason: session.survivorStopReason,
    responderSharingStartedAt: session.responderSharingStartedAt?.toISOString() ?? null,
    responderSharingStoppedAt: session.responderSharingStoppedAt?.toISOString() ?? null,
    expiresAt: session.expiresAt.toISOString(),
    expired: trackingSessionExpired(session.expiresAt),
    retentionUntil: session.retentionUntil.toISOString(),
    destination: {
      type: session.destinationType,
      label: session.destinationLabel,
      latitude: options.includeDestination === false ? null : destination?.lat ?? null,
      longitude: options.includeDestination === false ? null : destination?.lng ?? null,
      approvedAt: session.destinationApprovedAt?.toISOString() ?? null,
      setBy: session.destinationSetBy,
    },
    // The survivor always sees their own shared location. Staff routes decide
    // whether the requesting officer may see it.
    survivorLocation: options.includeSurvivorLocation && !sharingEnded ? serializeLocation(survivorRow) : null,
    responderLocation: options.includeResponderLocation && !sharingEnded ? serializeLocation(responderRow) : null,
    lastSurvivorAt: session.lastSurvivorAt?.toISOString() ?? null,
    lastResponderAt: session.lastResponderAt?.toISOString() ?? null,
  };
}

export type SerializedAssignment = {
  staffId: string;
  name: string;
  role: string;
  status: string;
  respondedAt: string | null;
};

export type SerializedEmergencyResponse = {
  responseId: string;
  referralId: string;
  status: EmergencyResponseStatus;
  statusLabel: string;
  institution: {
    id: string;
    name: string;
    type: string;
    latitude: number | null;
    longitude: number | null;
  };
  assignment: SerializedAssignment | null;
  assignments: SerializedAssignment[];
  statusHistory: { status: EmergencyResponseStatus; note: string; createdAt: string }[];
  tracking: SerializedTracking | null;
  createdAt: string;
  updatedAt: string;
};

export function serializeEmergencyResponse(
  response: ResponseForSerialization,
  options: {
    includeSurvivorLocation: boolean;
    includeResponderLocation: boolean;
    includeDestination?: boolean;
    includeAllAssignments?: boolean;
  },
  statusLabel: string,
): SerializedEmergencyResponse {
  const assignments = (response.assignments ?? []).map((assignment) => ({
    staffId: assignment.staffId,
    name: assignment.staff?.name ?? "Responder",
    role: assignment.staff?.role ?? "STAFF",
    status: assignment.status,
    respondedAt: assignment.respondedAt?.toISOString() ?? null,
  }));
  const accepted = assignments.find((assignment) => assignment.status === "ACCEPTED") ?? null;

  return {
    responseId: response.id,
    referralId: response.referralId,
    status: response.status,
    statusLabel,
    institution: {
      id: response.institution.id,
      name: response.institution.name,
      type: response.institution.type,
      latitude: response.institution.latitude,
      longitude: response.institution.longitude,
    },
    assignment: accepted,
    assignments: options.includeAllAssignments === false ? (accepted ? [accepted] : []) : assignments,
    statusHistory: (response.statusHistory ?? []).map((event) => ({
      status: event.status,
      note: event.note,
      createdAt: event.createdAt.toISOString(),
    })),
    tracking: serializeTracking(response.trackingSession, options),
    createdAt: response.createdAt.toISOString(),
    updatedAt: response.updatedAt.toISOString(),
  };
}
