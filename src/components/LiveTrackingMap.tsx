"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import "leaflet/dist/leaflet.css";

export type TrackingSessionDTO = {
  id: string;
  status: "WAITING" | "SUPPORTER_ACCEPTED" | "ON_THE_WAY" | "ARRIVED" | "STOPPED" | "EXPIRED";
  supporterAssigned: boolean;
  startedAt: string;
  endedAt: string | null;
  expiresAt: string;
  reporter: {
    lat: number | null;
    lng: number | null;
    accuracy: number | null;
    updatedAt: string | null;
    landmark: string;
  };
  supporter: {
    lat: number | null;
    lng: number | null;
    accuracy: number | null;
    updatedAt: string | null;
  };
};

type Props = {
  role: "reporter" | "supporter";
  /** Reporter credentials (sent only in POST body, never in URLs) */
  reference?: string;
  code?: string;
  /** Supporter referral ID */
  referralId?: string;
  initialSession?: TrackingSessionDTO | null;
  onSessionChange?: (session: TrackingSessionDTO | null) => void;
};

const STATUS_STEPS: Array<{ key: TrackingSessionDTO["status"]; label: string }> = [
  { key: "WAITING", label: "Waiting" },
  { key: "SUPPORTER_ACCEPTED", label: "Supporter accepted" },
  { key: "ON_THE_WAY", label: "On the way" },
  { key: "ARRIVED", label: "Arrived" },
];

const STALE_MS = 30 * 1000;
const INACCURATE_METERS = 100;

function formatAge(iso: string | null, nowMs: number): string {
  if (!iso) return "Not shared yet";
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 1000));
  if (diffSec < 5) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  return `${mins}m ago`;
}

function isStale(iso: string | null, nowMs: number): boolean {
  if (!iso) return false;
  return nowMs - new Date(iso).getTime() > STALE_MS;
}

export function LiveTrackingMap({
  role,
  reference,
  code,
  referralId,
  initialSession = null,
  onSessionChange,
}: Props) {
  const [session, setSession] = useState<TrackingSessionDTO | null>(initialSession);
  const [sharingGps, setSharingGps] = useState(false);
  const [gpsError, setGpsError] = useState("");
  const [offline, setOffline] = useState(false);
  const [landmarkInput, setLandmarkInput] = useState(initialSession?.reporter.landmark || "");
  const [landmarkSaved, setLandmarkSaved] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const reporterMarkerRef = useRef<import("leaflet").Marker | null>(null);
  const supporterMarkerRef = useRef<import("leaflet").Marker | null>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);

  const watchIdRef = useRef<number | null>(null);
  const lastSentAtRef = useRef<number>(0);

  const isTerminal =
    session?.status === "ARRIVED" || session?.status === "STOPPED" || session?.status === "EXPIRED";

  const updateSessionState = useCallback(
    (next: TrackingSessionDTO | null) => {
      setSession(next);
      onSessionChange?.(next);
    },
    [onSessionChange]
  );

  // Track online/offline state and tick clock for "last updated"
  useEffect(() => {
    setOffline(!navigator.onLine);
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    const clock = setInterval(() => setNowMs(Date.now()), 5000);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      clearInterval(clock);
    };
  }, []);

  const callApi = useCallback(
    async (payload: Record<string, unknown>) => {
      const endpoint = role === "reporter" ? "/api/tracking/reporter" : "/api/tracking/supporter";
      const authFields =
        role === "reporter" ? { reference, code } : { referralId };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...authFields, ...payload }),
      });
      const data = await res.json();
      if (data.session !== undefined) {
        updateSessionState(data.session);
      }
      return { ok: res.ok && data.ok, data };
    },
    [role, reference, code, referralId, updateSessionState]
  );

  // Poll the server every 6 seconds for the other party's latest position & status
  useEffect(() => {
    if (!session || isTerminal) return;
    const poll = setInterval(() => {
      if (!navigator.onLine) return;
      void callApi({ action: "status" }).catch(() => {});
    }, 6000);
    return () => clearInterval(poll);
  }, [session?.id, isTerminal, callApi]);

  // Stop watchPosition when session ends
  useEffect(() => {
    if (isTerminal && watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
      setSharingGps(false);
    }
  }, [isTerminal]);

  // Start watchPosition when sharingGps is active, throttling server updates to ~10s
  useEffect(() => {
    if (!sharingGps || isTerminal) return;
    if (!navigator.geolocation) {
      setGpsError("Location is not supported on this device/browser.");
      setSharingGps(false);
      return;
    }

    lastSentAtRef.current = 0;
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsError("");
        const now = Date.now();
        if (now - lastSentAtRef.current < 9500) return;
        lastSentAtRef.current = now;
        void callApi({
          action: "update",
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        }).catch(() => {});
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError("Location permission was denied. You can type a landmark or call for help below.");
        } else {
          setGpsError("Unable to read GPS signal right now. You can type a landmark below.");
        }
        setSharingGps(false);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
    watchIdRef.current = id;

    return () => {
      navigator.geolocation.clearWatch(id);
      watchIdRef.current = null;
    };
  }, [sharingGps, isTerminal, callApi]);

  // Auto-start GPS watch for reporter when session is active on mount
  useEffect(() => {
    if (role === "reporter" && session && !isTerminal && !sharingGps && !gpsError) {
      setSharingGps(true);
    }
  }, [role, session?.id, isTerminal]);

  // Initialize Leaflet map
  useEffect(() => {
    let cancelled = false;
    if (!mapContainerRef.current || mapRef.current) return;

    import("leaflet").then((L) => {
      if (cancelled || !mapContainerRef.current || mapRef.current) return;
      leafletRef.current = L;

      const map = L.map(mapContainerRef.current, {
        center: [9.03, 38.74], // Addis Ababa default center
        zoom: 13,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      mapRef.current = map;
    });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        reporterMarkerRef.current = null;
        supporterMarkerRef.current = null;
      }
    };
  }, []);

  // Update the two markers whenever coordinates change
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L || !session) return;

    const makeIcon = (color: string, label: string) =>
      L.divIcon({
        className: "yenederash-map-pin",
        html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
          <span style="background:${color};color:#fff;font-size:11px;font-weight:700;padding:2px 7px;border-radius:999px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.25);">${label}</span>
          <span style="width:12px;height:12px;border-radius:50%;background:${color};border:2px solid #fff;margin-top:2px;box-shadow:0 1px 4px rgba(0,0,0,.3);"></span>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

    const points: Array<[number, number]> = [];

    if (session.reporter.lat !== null && session.reporter.lng !== null) {
      const pos: [number, number] = [session.reporter.lat, session.reporter.lng];
      points.push(pos);
      const label = role === "reporter" ? "You (Reporter)" : "Reporter";
      if (!reporterMarkerRef.current) {
        reporterMarkerRef.current = L.marker(pos, { icon: makeIcon("#5B2A86", label) }).addTo(map);
      } else {
        reporterMarkerRef.current.setLatLng(pos);
      }
    } else if (reporterMarkerRef.current) {
      reporterMarkerRef.current.remove();
      reporterMarkerRef.current = null;
    }

    if (session.supporter.lat !== null && session.supporter.lng !== null) {
      const pos: [number, number] = [session.supporter.lat, session.supporter.lng];
      points.push(pos);
      const label = role === "supporter" ? "You (Supporter)" : "Supporter";
      if (!supporterMarkerRef.current) {
        supporterMarkerRef.current = L.marker(pos, { icon: makeIcon("#067647", label) }).addTo(map);
      } else {
        supporterMarkerRef.current.setLatLng(pos);
      }
    } else if (supporterMarkerRef.current) {
      supporterMarkerRef.current.remove();
      supporterMarkerRef.current = null;
    }

    if (points.length === 2) {
      map.fitBounds(L.latLngBounds(points), { padding: [45, 45], maxZoom: 16 });
    } else if (points.length === 1) {
      map.setView(points[0], 15);
    }
  }, [session, role]);

  const handleStopSharing = async () => {
    setActionBusy(true);
    setSharingGps(false);
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    try {
      await callApi({ action: "stop" });
    } finally {
      setActionBusy(false);
    }
  };

  const handleSupporterAcceptAndShare = async () => {
    setActionBusy(true);
    try {
      const res = await callApi({ action: "accept" });
      if (res.ok) setSharingGps(true);
    } finally {
      setActionBusy(false);
    }
  };

  const handleSupporterStatus = async (nextStatus: "ON_THE_WAY" | "ARRIVED") => {
    setActionBusy(true);
    try {
      await callApi({ action: "set_status", nextStatus });
      if (nextStatus === "ARRIVED") setSharingGps(false);
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveLandmark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!landmarkInput.trim()) return;
    setActionBusy(true);
    setLandmarkSaved("");
    try {
      const res = await callApi({ action: "update", landmark: landmarkInput.trim() });
      if (res.ok) setLandmarkSaved("Landmark shared with your supporter.");
      else setLandmarkSaved("Could not send landmark right now. Please call the emergency number below.");
    } catch {
      setLandmarkSaved("No internet connection. Please call the emergency number below.");
    } finally {
      setActionBusy(false);
    }
  };

  const reporterStale = isStale(session?.reporter.updatedAt ?? null, nowMs);
  const supporterStale = isStale(session?.supporter.updatedAt ?? null, nowMs);
  const reporterInaccurate = (session?.reporter.accuracy ?? 0) > INACCURATE_METERS;
  const supporterInaccurate = (session?.supporter.accuracy ?? 0) > INACCURATE_METERS;

  return (
    <div className="card p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-ink">Live Location Sharing</h3>
          <p className="text-xs text-[#5F5968]">
            Private session (auto-stops on arrival, case closure, or after 1 hour; positions are then deleted).
          </p>
        </div>

        {session && !isTerminal && (
          <button
            type="button"
            onClick={handleStopSharing}
            disabled={actionBusy}
            className="btn btn-emergency py-2 px-4 min-h-[42px] text-sm"
          >
            Stop sharing
          </button>
        )}
      </div>

      {/* 4-Step Status Indicator */}
      {session && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" aria-label="Tracking status">
          {STATUS_STEPS.map((step, index) => {
            const currentIdx = STATUS_STEPS.findIndex((s) => s.key === session.status);
            const active = session.status === step.key;
            const passed = currentIdx > index;
            return (
              <div
                key={step.key}
                className={`rounded-md border px-3 py-2 text-xs font-semibold text-center ${
                  active
                    ? "border-primary bg-primary-soft text-primary"
                    : passed
                      ? "border-success/30 bg-success-soft text-success"
                      : "border-[#E5E1EA] bg-[#FAF8FC] text-[#6B6573]"
                }`}
              >
                {passed ? "✓ " : ""}
                {step.label}
              </div>
            );
          })}
        </div>
      )}

      {isTerminal && (
        <div className="rounded-md border border-[#CFE3DC] bg-success-soft p-3 text-sm text-ink">
          <p className="font-semibold">
            {session?.status === "ARRIVED"
              ? "Supporter arrived — live location sharing stopped and positions were deleted."
              : session?.status === "EXPIRED"
                ? "1-hour limit reached — live location sharing stopped and positions were deleted."
                : "Live location sharing stopped and positions were deleted."}
          </p>
        </div>
      )}

      {/* Supporter Controls */}
      {role === "supporter" && session && !isTerminal && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-[#E5E1EA] bg-[#FAF8FC] p-3">
          {!session.supporterAssigned || session.status === "WAITING" ? (
            <button
              type="button"
              onClick={handleSupporterAcceptAndShare}
              disabled={actionBusy}
              className="btn btn-primary py-2 px-4 min-h-[42px] text-sm"
            >
              Accept &amp; share my location
            </button>
          ) : (
            <>
              {!sharingGps && (
                <button
                  type="button"
                  onClick={() => setSharingGps(true)}
                  className="btn btn-primary py-2 px-4 min-h-[42px] text-sm"
                >
                  Resume my GPS sharing
                </button>
              )}
              {session.status !== "ON_THE_WAY" && (
                <button
                  type="button"
                  onClick={() => handleSupporterStatus("ON_THE_WAY")}
                  disabled={actionBusy}
                  className="btn btn-secondary py-2 px-4 min-h-[42px] text-sm"
                >
                  Mark On the way
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSupporterStatus("ARRIVED")}
                disabled={actionBusy}
                className="btn btn-secondary py-2 px-4 min-h-[42px] text-sm"
              >
                Mark Arrived (stop &amp; delete)
              </button>
            </>
          )}
        </div>
      )}

      {/* Leaflet Map */}
      {!isTerminal && (
        <div
          ref={mapContainerRef}
          className="w-full h-[300px] sm:h-[360px] rounded-lg border border-[#D8D2DE] overflow-hidden z-0"
          aria-label="Live location map"
        />
      )}

      {/* Last Updated & Accuracy Warnings */}
      {session && !isTerminal && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-md border border-[#E5E1EA] p-3 space-y-1">
            <p className="font-bold text-primary">Reporter Location</p>
            <p className="text-[#5F5968]">
              Last updated: <span className="font-medium text-ink">{formatAge(session.reporter.updatedAt, nowMs)}</span>
            </p>
            {session.reporter.accuracy !== null && (
              <p className="text-[#5F5968]">Accuracy: ±{Math.round(session.reporter.accuracy)}m</p>
            )}
            {session.reporter.landmark && (
              <p className="text-ink">
                <span className="font-semibold">Landmark:</span> {session.reporter.landmark}
              </p>
            )}
            {(reporterStale || reporterInaccurate) && (
              <p className="text-warning font-semibold">
                ⚠ {reporterStale ? "Location may be outdated. " : ""}
                {reporterInaccurate ? "GPS accuracy is low." : ""}
              </p>
            )}
          </div>

          <div className="rounded-md border border-[#E5E1EA] p-3 space-y-1">
            <p className="font-bold text-success">Supporter Location</p>
            <p className="text-[#5F5968]">
              Last updated: <span className="font-medium text-ink">{formatAge(session.supporter.updatedAt, nowMs)}</span>
            </p>
            {session.supporter.accuracy !== null && (
              <p className="text-[#5F5968]">Accuracy: ±{Math.round(session.supporter.accuracy)}m</p>
            )}
            {(supporterStale || supporterInaccurate) && (
              <p className="text-warning font-semibold">
                ⚠ {supporterStale ? "Location may be outdated. " : ""}
                {supporterInaccurate ? "GPS accuracy is low." : ""}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Permission Denied / Offline Fallback: Landmark + Phone Numbers */}
      {(gpsError || offline || role === "reporter") && !isTerminal && (
        <div className="rounded-md border border-[#F0D68A] bg-warning-soft p-4 space-y-3 text-sm">
          {gpsError && <p className="font-semibold text-warning">{gpsError}</p>}
          {offline && (
            <p className="font-semibold text-emergency">
              You appear to be offline. Live map updates need internet—please call an emergency number if you are in danger.
            </p>
          )}

          {role === "reporter" && (
            <form onSubmit={handleSaveLandmark} className="space-y-2">
              <label htmlFor="landmark-fallback" className="block font-medium text-ink">
                Describe a nearby landmark (if GPS is unavailable or denied)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="landmark-fallback"
                  className="input py-2 min-h-[42px] text-sm flex-1"
                  maxLength={300}
                  placeholder="e.g., Near Bole Medhanialem Church, blue gate"
                  value={landmarkInput}
                  onChange={(e) => setLandmarkInput(e.target.value)}
                />
                <button type="submit" disabled={actionBusy} className="btn btn-secondary py-2 px-4 min-h-[42px] text-sm">
                  Send landmark
                </button>
              </div>
              {landmarkSaved && <p className="text-xs font-medium text-ink">{landmarkSaved}</p>}
            </form>
          )}

          <div className="pt-1 border-t border-[#E6D6A6] flex flex-wrap items-center justify-between gap-2 text-xs text-ink">
            <span>
              <strong>Emergency numbers (Ethiopia):</strong> Police{" "}
              <a href="tel:991" className="underline font-bold">991</a> · Ambulance{" "}
              <a href="tel:907" className="underline font-bold">907</a> · Fire/Emergency{" "}
              <a href="tel:939" className="underline font-bold">939</a>
            </span>
            <Link href="/support" className="font-semibold text-primary underline">
              View Support Directory →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
