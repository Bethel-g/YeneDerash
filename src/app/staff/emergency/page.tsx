"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  EmergencyLiveMap,
  type LiveLocation,
} from "@/components/EmergencyLiveMap";
import { useI18n } from "@/components/LanguageProvider";

type EmergencyResponse = {
  responseId: string;
  referralId: string;
  status: string;
  statusLabel: string;
  assignment: { staffId: string; name: string; status: string } | null;
  tracking: {
    sessionId: string;
    consentAt: string | null;
    survivorSharingStoppedAt: string | null;
    responderSharingStartedAt: string | null;
    responderSharingStoppedAt: string | null;
    expiresAt: string;
    expired: boolean;
    survivorLocation: LiveLocation | null;
    responderLocation: LiveLocation | null;
  } | null;
  liveLocationRestricted: boolean;
  assignedToMe: boolean;
  canAccept: boolean;
  reportReference: string;
  reportType: string;
  locationText: string;
  createdAt: string;
};

function isSharingActive(response: EmergencyResponse): boolean {
  const tracking = response.tracking;
  return Boolean(
    tracking &&
    tracking.consentAt &&
    !tracking.expired &&
    !tracking.survivorSharingStoppedAt &&
    !tracking.responderSharingStoppedAt &&
    ["RECEIVED", "ASSIGNED", "EN_ROUTE"].includes(response.status),
  );
}

export default function StaffEmergencyPage() {
  const { t } = useI18n();
  const [responses, setResponses] = useState<EmergencyResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyResponse, setBusyResponse] = useState<string | null>(null);
  const [shareResponseId, setShareResponseId] = useState<string | null>(null);
  const [locationError, setLocationError] = useState("");
  const latestPositionRef = useRef<GeolocationPosition | null>(null);

  const loadResponses = useCallback(async () => {
    try {
      const response = await fetch("/api/staff/emergency?filter=active", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        setError(data.message || "Could not load emergency responses.");
        return;
      }
      setError("");
      setResponses(data.responses || []);
    } catch {
      setError("Could not load emergency responses. Check your connection.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadResponses();
    const interval = window.setInterval(() => void loadResponses(), 5000);
    return () => window.clearInterval(interval);
  }, [loadResponses]);

  const postAction = async (
    response: EmergencyResponse,
    endpoint: "assign" | "status",
    body: Record<string, string>,
  ) => {
    setBusyResponse(response.responseId);
    setError("");
    try {
      const result = await fetch(`/api/staff/emergency/${response.responseId}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await result.json();
      if (!result.ok || !data.ok) throw new Error(data.message || "Could not update this response.");
      await loadResponses();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not update this response.");
    } finally {
      setBusyResponse(null);
    }
  };

  const startSharing = async (response: EmergencyResponse) => {
    if (!response.tracking || !isSharingActive(response) || busyResponse) return;
    if (!navigator.geolocation) {
      setLocationError(t("location_unavailable_live"));
      return;
    }
    setBusyResponse(response.responseId);
    setLocationError("");
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          maximumAge: 5000,
          timeout: 15000,
        });
      });
      const result = await fetch(`/api/staff/emergency/${response.responseId}/location`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          heading: position.coords.heading,
          speed: position.coords.speed,
          capturedAt: new Date(position.timestamp).toISOString(),
        }),
      });
      const data = await result.json();
      if (!result.ok || !data.ok) throw new Error(data.message || t("location_unavailable_live"));
      latestPositionRef.current = position;
      setShareResponseId(response.responseId);
      await loadResponses();
    } catch (shareError) {
      setLocationError(shareError instanceof Error ? shareError.message : t("location_unavailable_live"));
    } finally {
      setBusyResponse(null);
    }
  };

  const stopSharing = async (response: EmergencyResponse) => {
    setBusyResponse(response.responseId);
    setLocationError("");
    try {
      const result = await fetch(`/api/staff/emergency/${response.responseId}/location`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "stop" }),
      });
      const data = await result.json();
      if (!result.ok || !data.ok) throw new Error(data.message || "Could not stop sharing.");
      setShareResponseId(null);
      latestPositionRef.current = null;
      await loadResponses();
    } catch (stopError) {
      setError(stopError instanceof Error ? stopError.message : "Could not stop sharing.");
    } finally {
      setBusyResponse(null);
    }
  };

  const sharingResponse = responses.find((response) =>
    response.responseId === shareResponseId && isSharingActive(response),
  );

  useEffect(() => {
    if (!sharingResponse?.tracking || !navigator.geolocation) return;

    let watchId: number | null = null;
    let disposed = false;
    const expiresAt = new Date(sharingResponse.tracking.expiresAt).getTime();
    const responseId = sharingResponse.responseId;

    const stopWatch = () => {
      disposed = true;
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      window.clearInterval(sendInterval);
      latestPositionRef.current = null;
      setShareResponseId((current) => current === responseId ? null : current);
    };

    watchId = navigator.geolocation.watchPosition(
      (position) => {
        latestPositionRef.current = position;
        setLocationError("");
      },
      () => {
        setLocationError(t("location_unavailable_live"));
        if (watchId !== null) navigator.geolocation.clearWatch(watchId);
        watchId = null;
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    );

    const sendInterval = window.setInterval(() => {
      if (disposed || !latestPositionRef.current) return;
      if (Date.now() >= expiresAt) {
        setLocationError(t("location_unavailable_live"));
        stopWatch();
        return;
      }
      const position = latestPositionRef.current;
      void fetch(`/api/staff/emergency/${responseId}/location`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          heading: position.coords.heading,
          speed: position.coords.speed,
          capturedAt: new Date(position.timestamp).toISOString(),
        }),
      }).then((result) => {
        if (result.status === 409 || result.status === 410) {
          setLocationError(t("location_unavailable_live"));
          stopWatch();
        } else if (!result.ok) {
          setLocationError(t("send_failed"));
        }
      }).catch(() => setLocationError(t("send_failed")));
    }, 10000);

    return stopWatch;
  }, [
    sharingResponse?.responseId,
    sharingResponse?.tracking?.sessionId,
    sharingResponse?.tracking?.expiresAt,
  ]);

  const progressLabel = (status: string) => {
    if (status === "ARRIVED" || status === "IN_PROGRESS") return t("arrived");
    if (status === "EN_ROUTE") return t("on_the_way");
    if (status === "ASSIGNED") return t("supporter_accepted");
    return t("waiting");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/staff/dashboard" className="btn btn-ghost pl-0 no-underline text-[#5B3B6B]">← {t("back")}</Link>
          <p className="mt-2 text-sm font-bold uppercase tracking-wide text-emergency">{t("urgent_report")}</p>
          <h1 className="text-[32px] leading-tight font-bold text-ink">Emergency responses</h1>
          <p className="text-base text-[#5B3B6B] mt-1">Accept a case, share your location when the survivor consents, and update response status.</p>
        </div>
        <Link href="/staff/dashboard" className="btn btn-secondary no-underline min-h-[48px]">Staff dashboard</Link>
      </div>

      <div className="rounded-card border border-[#F0D68A] bg-warning-soft p-4 text-sm text-ink">
        Only the assigned responder can view shared locations. The map uses OpenStreetMap tiles.
      </div>
      {error && <div className="rounded-card border border-[#F2B8B5] bg-emergency-soft p-4 text-sm text-[#7A1F1A]" role="alert">{error}</div>}
      {loading ? (
        <div className="card p-6 text-[#5B3B6B]">Loading emergency responses...</div>
      ) : responses.length === 0 ? (
        <div className="card p-6 text-[#5B3B6B]">No active emergency responses.</div>
      ) : (
        <div className="space-y-4">
          {responses.map((response) => {
            const active = isSharingActive(response);
            const hasAcceptedAssignment = response.assignedToMe;
            const locations = response.tracking;
            const allowMap = hasAcceptedAssignment && !response.liveLocationRestricted && active;
            return (
              <article key={response.responseId} className="card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-lg font-bold text-ink">{response.reportReference}</p>
                    <p className="text-sm text-[#5B3B6B] mt-1">{response.statusLabel} · {new Date(response.createdAt).toLocaleString()}</p>
                    <p className="mt-2 inline-flex rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-primary">
                      {progressLabel(response.status)}
                    </p>
                  </div>
                  {response.assignment && (
                    <p className="text-sm text-[#5B3B6B]">{response.assignment.name} · {response.assignedToMe ? t("supporter_accepted") : "Assigned to another responder"}</p>
                  )}
                </div>

                {response.canAccept && (
                  <button
                    type="button"
                    className="btn btn-primary min-h-[48px]"
                    onClick={() => postAction(response, "assign", { action: "accept" })}
                    disabled={busyResponse === response.responseId}
                  >
                    {busyResponse === response.responseId ? t("saving") : "Accept case"}
                  </button>
                )}

                {response.liveLocationRestricted && (
                  <p className="rounded-control bg-[#F7F5FA] p-4 text-sm text-[#5B3B6B]">
                    Live locations are private to the assigned responder.
                  </p>
                )}

                {hasAcceptedAssignment && !response.liveLocationRestricted && (
                  <>
                    {response.locationText && (
                      <div className="rounded-control border border-border p-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#5B3B6B]">{t("landmark_label")}</p>
                        <p className="mt-1 text-base text-ink whitespace-pre-wrap">{response.locationText}</p>
                      </div>
                    )}
                    {locations?.consentAt ? (
                      allowMap ? (
                        <>
                          {locations.survivorLocation || locations.responderLocation ? (
                            <EmergencyLiveMap
                              survivor={locations.survivorLocation}
                              supporter={locations.responderLocation}
                            />
                          ) : (
                            <p className="rounded-control bg-[#F7F5FA] p-4 text-sm text-[#5B3B6B]">{t("no_live_locations")}</p>
                          )}
                          <div className="grid gap-3 sm:grid-cols-2 text-sm text-[#5B3B6B]">
                            {[locations.survivorLocation, locations.responderLocation].map((point, index) => {
                              if (!point) return null;
                              const age = Math.max(0, Date.now() - new Date(point.receivedAt).getTime());
                              const label = index === 0 ? t("survivor_location") : t("supporter_location");
                              return (
                                <div key={label} className="rounded-control border border-border p-3">
                                  <p className="font-semibold text-ink">{label}</p>
                                  <p>{t("last_updated", { time: new Date(point.receivedAt).toLocaleTimeString() })}</p>
                                  {age > 30000 && <p className="mt-1 text-warning">{t("location_old")}</p>}
                                  {point.accuracy !== null && point.accuracy > 100 && (
                                    <p className="mt-1 text-warning">{t("location_inaccurate", { meters: Math.ceil(point.accuracy) })}</p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                          {shareResponseId !== response.responseId && (
                            <button
                              type="button"
                              className="btn btn-primary min-h-[48px]"
                              onClick={() => startSharing(response)}
                              disabled={busyResponse === response.responseId || Boolean(shareResponseId && shareResponseId !== response.responseId)}
                            >
                              {busyResponse === response.responseId ? t("getting_location") : t("start_supporter_sharing")}
                            </button>
                          )}
                          {shareResponseId === response.responseId && (
                            <button
                              type="button"
                              className="btn btn-emergency min-h-[48px]"
                              onClick={() => stopSharing(response)}
                              disabled={busyResponse === response.responseId}
                            >
                              {t("stop_sharing")}
                            </button>
                          )}
                          {locationError && hasAcceptedAssignment && (
                            <p className="text-sm text-[#7A1F1A]" role="alert">{locationError}</p>
                          )}
                        </>
                      ) : (
                        <p className="rounded-control bg-[#F7F5FA] p-4 text-sm text-[#5B3B6B]">{t("location_sharing_off")}</p>
                      )
                    ) : (
                      <p className="rounded-control bg-[#F7F5FA] p-4 text-sm text-[#5B3B6B]">{t("waiting")} — waiting for the survivor to choose whether to share location.</p>
                    )}
                    {hasAcceptedAssignment && response.status === "ASSIGNED" && (
                      <button
                        type="button"
                        className="btn btn-secondary min-h-[48px]"
                        onClick={() => postAction(response, "status", { status: "EN_ROUTE" })}
                        disabled={busyResponse === response.responseId}
                      >
                        {t("on_the_way")}
                      </button>
                    )}
                    {hasAcceptedAssignment && ["ASSIGNED", "EN_ROUTE"].includes(response.status) && (
                      <button
                        type="button"
                        className="btn btn-secondary min-h-[48px]"
                        onClick={() => postAction(response, "status", { status: "ARRIVED" })}
                        disabled={busyResponse === response.responseId}
                      >
                        {t("arrived")}
                      </button>
                    )}
                    {hasAcceptedAssignment && ["ARRIVED", "IN_PROGRESS"].includes(response.status) && (
                      <button
                        type="button"
                        className="btn btn-secondary min-h-[48px]"
                        onClick={() => postAction(response, "status", { status: "CLOSED" })}
                        disabled={busyResponse === response.responseId}
                      >
                        Close case
                      </button>
                    )}
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
