"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/LanguageProvider";
import { STATUS_KEYS } from "@/lib/i18n";
import { NotificationBell } from "@/components/NotificationBell";
import {
  EmergencyLiveMap,
  EmergencyLocationFallback,
  type LiveLocation,
} from "@/components/EmergencyLiveMap";

type Referral = {
  id: string;
  institutionName: string;
  institutionType: string;
  status: string;
  acknowledgedAt: string | null;
};

type TrackResult = {
  reference: string;
  reportType: string;
  isUrgent: boolean;
  createdAt: string;
  referrals: Referral[];
};

type EmergencyResponse = {
  responseId: string;
  referralId: string;
  status: string;
  statusLabel: string;
  assignment: { staffId: string; name: string; status: string } | null;
  statusHistory: { status: string; note: string; createdAt: string }[];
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
  trackingToken: string | null;
  canStartTracking: boolean;
  locationText: string;
};

type NotificationItem = { id: string; type: string; title: string; body: string; isRead: boolean; createdAt: string };
type MessageItem = { id: string; senderType: string; senderName: string; body: string; createdAt: string };
type Conversation = { referralId: string; institutionName: string; status: string; conversationStatus: string; messages: MessageItem[] };

export default function TrackPage() {
  const { t } = useI18n();
  const [reference, setReference] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<TrackResult | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [chatInputs, setChatInputs] = useState<Record<string, string>>({});
  const [sending, setSending] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string>("");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [prefSaving, setPrefSaving] = useState(false);
  const [emergencyResponses, setEmergencyResponses] = useState<EmergencyResponse[]>([]);
  const [emergencyError, setEmergencyError] = useState("");
  const [emergencyActionBusy, setEmergencyActionBusy] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [autoCheck, setAutoCheck] = useState(false);

  useEffect(() => {
    const rawBootstrap = sessionStorage.getItem("yenederash_track_bootstrap");
    if (rawBootstrap) {
      sessionStorage.removeItem("yenederash_track_bootstrap");
      try {
        const bootstrap = JSON.parse(rawBootstrap) as { reference?: string; code?: string };
        if (bootstrap.reference && bootstrap.code) {
          setReference(bootstrap.reference);
          setCode(bootstrap.code);
          setAutoCheck(true);
          return;
        }
      } catch {
        sessionStorage.removeItem("yenederash_track_bootstrap");
      }
    }
    const savedRef = sessionStorage.getItem("yenederash_track_ref");
    if (savedRef) setReference(savedRef);
  }, []);

  useEffect(() => {
    if (!result || !reference.trim() || !code.trim()) return;
    const interval = window.setInterval(() => {
      void Promise.all([
        loadNotifications(reference.trim(), code.trim()),
        loadMessages(reference.trim(), code.trim()),
      ]);
    }, 10000);
    return () => window.clearInterval(interval);
  }, [result, reference, code]);

  useEffect(() => {
    if (!result?.isUrgent || !reference.trim() || !code.trim()) return;
    const interval = window.setInterval(() => {
      void loadEmergency(reference.trim(), code.trim());
    }, 5000);
    return () => window.clearInterval(interval);
  }, [result, reference, code]);

  const loadMessages = async (ref: string, c: string) => {
    const res = await fetch("/api/reports/messages/list", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference: ref, code: c }),
    });
    const data = await res.json();
    if (res.ok && data.ok) setConversations(data.conversations || []);
  };

  const loadNotifications = async (ref: string, c: string) => {
    const res = await fetch("/api/reports/notifications", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference: ref, code: c }),
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      setNotifications(data.notifications || []);
      if (data.referrals) setResult((previous) => previous ? { ...previous, referrals: data.referrals } : previous);
    }
  };

  const loadEmergency = async (ref: string, c: string) => {
    try {
      const response = await fetch("/api/reports/emergency/tracking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: ref, code: c }),
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        setEmergencyError(data.message || t("send_failed"));
        return;
      }
      setEmergencyError("");
      setEmergencyResponses(data.responses || []);
    } catch {
      setEmergencyError(t("send_failed"));
    }
  };

  const check = async () => {
    if (loading) return;
    setLoading(true);
    setError("");
    setResult(null);
    setNotifications([]);
    setConversations([]);
    setEmergencyResponses([]);
    setEmergencyError("");
    try {
      const res = await fetch("/api/reports/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: reference.trim(), code: code.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(t("not_found"));
        return;
      }
      setResult(data.report);
      setNotificationsEnabled(!!data.report.notificationsEnabled);
      await Promise.all([
        loadNotifications(reference.trim(), code.trim()),
        loadMessages(reference.trim(), code.trim()),
        data.report.isUrgent ? loadEmergency(reference.trim(), code.trim()) : Promise.resolve(),
      ]);
    } catch {
      setError(t("send_failed"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!autoCheck || !reference.trim() || !code.trim()) return;
    setAutoCheck(false);
    void check();
  }, [autoCheck, reference, code]);

  const activeEmergency = emergencyResponses.find((response) =>
    response.tracking?.sessionId || ["ASSIGNED", "EN_ROUTE", "ARRIVED", "IN_PROGRESS"].includes(response.status),
  ) || emergencyResponses[0] || null;
  const activeTracking = activeEmergency?.tracking || null;
  const liveSharingActive = Boolean(
    activeTracking &&
    activeTracking.consentAt &&
    !activeTracking.expired &&
    !activeTracking.survivorSharingStoppedAt &&
    !activeTracking.responderSharingStoppedAt &&
    ["RECEIVED", "ASSIGNED", "EN_ROUTE"].includes(activeEmergency?.status || ""),
  );

  useEffect(() => {
    if (!result?.isUrgent || !activeEmergency || !activeTracking || !activeEmergency.trackingToken || !liveSharingActive) return;
    if (!navigator.geolocation) {
      setLocationError(t("location_unavailable_live"));
      return;
    }

    let watchId: number | null = null;
    let latestPosition: GeolocationPosition | null = null;
    let disposed = false;
    const sessionId = activeTracking.sessionId;
    const token = activeEmergency.trackingToken;
    const expiresAt = new Date(activeTracking.expiresAt).getTime();

    const stopWatch = () => {
      disposed = true;
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      window.clearInterval(sendInterval);
    };

    watchId = navigator.geolocation.watchPosition(
      (position) => {
        latestPosition = position;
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
      if (disposed || !latestPosition) return;
      if (Date.now() >= expiresAt) {
        setLocationError(t("location_unavailable_live"));
        stopWatch();
        return;
      }
      const position = latestPosition;
      void fetch("/api/reports/emergency/location", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-tracking-token": token,
        },
        body: JSON.stringify({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          heading: position.coords.heading,
          speed: position.coords.speed,
          capturedAt: new Date(position.timestamp).toISOString(),
        }),
      }).then((response) => {
        if (response.status === 409 || response.status === 410) {
          setLocationError(t("location_unavailable_live"));
          stopWatch();
        } else if (!response.ok) {
          setLocationError(t("send_failed"));
        }
      }).catch(() => setLocationError(t("send_failed")));
    }, 10000);

    return stopWatch;
  }, [
    result?.isUrgent,
    activeEmergency?.trackingToken,
    activeEmergency?.status,
    activeTracking?.sessionId,
    activeTracking?.expiresAt,
    liveSharingActive,
  ]);

  const stopEmergencySharing = async () => {
    if (!activeEmergency || emergencyActionBusy) return;
    setEmergencyActionBusy(true);
    setEmergencyError("");
    try {
      const response = await fetch("/api/reports/emergency/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference: reference.trim(),
          code: code.trim(),
          referralId: activeEmergency.referralId,
          action: "stop",
          reason: "Survivor stopped sharing",
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.message || t("send_failed"));
      setLocationError("");
      await loadEmergency(reference.trim(), code.trim());
    } catch (error) {
      setEmergencyError(error instanceof Error ? error.message : t("send_failed"));
    } finally {
      setEmergencyActionBusy(false);
    }
  };

  const startEmergencySharing = async () => {
    if (!activeEmergency || !activeEmergency.canStartTracking || emergencyActionBusy) return;
    setEmergencyActionBusy(true);
    setEmergencyError("");
    setLocationError("");
    try {
      if (!navigator.geolocation) throw new Error(t("location_unavailable_live"));
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          maximumAge: 5000,
          timeout: 15000,
        });
      });
      const consentResponse = await fetch("/api/reports/emergency/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference: reference.trim(),
          code: code.trim(),
          referralId: activeEmergency.referralId,
          action: "start",
          consent: true,
        }),
      });
      const consentData = await consentResponse.json();
      if (!consentResponse.ok || !consentData.ok || !consentData.trackingToken) {
        throw new Error(consentData.message || t("send_failed"));
      }
      const locationResponse = await fetch("/api/reports/emergency/location", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-tracking-token": consentData.trackingToken,
        },
        body: JSON.stringify({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          heading: position.coords.heading,
          speed: position.coords.speed,
          capturedAt: new Date(position.timestamp).toISOString(),
        }),
      });
      if (!locationResponse.ok) setLocationError(t("location_unavailable_live"));
      await loadEmergency(reference.trim(), code.trim());
    } catch (error) {
      setEmergencyError(error instanceof Error ? error.message : t("location_unavailable_live"));
    } finally {
      setEmergencyActionBusy(false);
    }
  };

  const sendMessage = async (referralId: string) => {
    const text = (chatInputs[referralId] || "").trim();
    if (!text || sending) return;
    setSending(referralId);
    setChatError("");
    try {
      const res = await fetch("/api/reports/messages/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: reference.trim(), code: code.trim(), referralId, body: text }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setChatError(data.message || t("send_failed"));
        return;
      }
      setChatInputs((p) => ({ ...p, [referralId]: "" }));
      await loadMessages(reference.trim(), code.trim());
    } catch {
      setChatError(t("send_failed"));
    } finally {
      setSending(null);
    }
  };

  const toggleNotifications = async () => {
    setPrefSaving(true);
    try {
      const next = !notificationsEnabled;
      const res = await fetch("/api/reports/preferences", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: reference.trim(), code: code.trim(), notificationsEnabled: next }),
      });
      const data = await res.json();
      if (res.ok && data.ok) setNotificationsEnabled(next);
    } finally {
      setPrefSaving(false);
    }
  };

  const markNotificationsRead = async () => {
    try {
      await fetch("/api/reports/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: reference.trim(), code: code.trim() }),
      });
      setNotifications((previous) => previous.map((notification) => ({ ...notification, isRead: true })));
    } catch {
      setChatError("Could not mark notifications as read.");
    }
  };

  const setConversation = async (referralId: string, action: "pause" | "resume" | "close") => {
    try {
      const res = await fetch("/api/reports/conversation-status", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: reference.trim(), code: code.trim(), referralId, action }),
      });
      const data = await res.json();
      if (res.ok && data.ok) await loadMessages(reference.trim(), code.trim());
    } catch {}
  };

  const statusLabel = (status: string) => t(STATUS_KEYS[status] || "status_pending_delivery");
  const statusClass = (status: string) => {
    if (status === "ACKNOWLEDGED" || status === "ACCEPTED" || status === "COMPLETED") return "bg-success-soft text-[#085D3A]";
    if (status === "DELIVERY_FAILED") return "bg-emergency-soft text-emergency";
    if (status === "UNDER_REVIEW" || status === "AWAITING_ACTION" || status === "PENDING_DELIVERY" || status === "DELIVERED") return "bg-warning-soft text-warning";
    return "bg-[#F2F4F7] text-[#3F3350]";
  };

  return (
    <div className="max-w-[860px] space-y-4">
      <Link href="/" className="btn btn-ghost pl-0 no-underline text-[#5B3B6B]">← {t("back")}</Link>
      <p className="text-sm font-bold uppercase tracking-wide text-primary">{t("track_report")}</p>
      <h1 className="text-[32px] leading-tight font-bold text-ink">{t("track_title")}</h1>
      <p className="text-base text-[#5B3B6B]">{t("track_lead")}</p>

      <div className="card p-5 sm:p-6 space-y-4">
        <div>
          <label htmlFor="trackReference" className="field-label">{t("reference_label")}</label>
          <input id="trackReference" className="input font-mono" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="SH-XXXX-XXXX" autoComplete="off" />
        </div>
        <div>
          <label htmlFor="trackCode" className="field-label">{t("private_code_label_plain")}</label>
          <input id="trackCode" className="input font-mono" type="password" value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXXXXXX" autoComplete="off" />
        </div>
        {error && (
          <div className="rounded-card border border-[#F2B8B5] bg-emergency-soft p-4 text-sm text-[#7A1F1A]" role="alert">{error}</div>
        )}
        <div>
          <button type="button" className="btn btn-primary" onClick={check} disabled={loading || !reference.trim() || !code.trim()}>
            {loading ? t("checking") : t("check_status")}
          </button>
        </div>
      </div>

      {result && (
        <>
          <div className="card p-5 sm:p-6 space-y-4" aria-live="polite">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm text-[#5B3B6B]">{t("reference_label")}</p>
                <p className="font-mono text-lg font-bold text-ink">{result.reference}</p>
              </div>
              <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${result.isUrgent ? "bg-emergency-soft text-emergency" : "bg-primary-soft text-primary"}`}>
                {result.isUrgent ? t("urgent_report") : t("standard_report")}
              </span>
              <NotificationBell count={notifications.filter((notification) => !notification.isRead).length} href="#notifications" label={t("notifications_title")} />
            </div>
            <p className="text-sm text-[#5B3B6B]">{t("submitted_at")}: {new Date(result.createdAt).toLocaleString()}</p>

            <div>
              <h2 className="text-lg font-semibold text-ink mb-3">{t("referral_status")}</h2>
              <div className="space-y-3">
                {result.referrals.map((r) => (
                  <div key={r.id} className="rounded-card border border-border bg-[#FAFAF8] p-4 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-ink">{r.institutionName}</p>
                      <p className="text-sm text-[#5B3B6B] mt-1">
                        {r.acknowledgedAt ? `${t("acknowledged_at")}: ${new Date(r.acknowledgedAt).toLocaleString()}` : t("not_acknowledged_yet")}
                      </p>
                    </div>
                    <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${statusClass(r.status)}`}>
                      {statusLabel(r.status)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {result.isUrgent && activeEmergency && (
            <section className="card p-5 sm:p-6 space-y-4" aria-live="polite">
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-emergency">{t("urgent_report")}</p>
                <h2 className="text-xl font-bold text-ink mt-1">{t("live_tracking_title")}</h2>
                <p className="text-sm text-[#5B3B6B] mt-1">{t("map_privacy_note")}</p>
              </div>

              <div className="flex flex-wrap gap-2" aria-label={t("live_tracking_title")}>
                {[
                  { label: t("waiting"), active: true },
                  { label: t("supporter_accepted"), active: ["ASSIGNED", "EN_ROUTE", "ARRIVED", "IN_PROGRESS"].includes(activeEmergency.status) },
                  { label: t("on_the_way"), active: ["EN_ROUTE", "ARRIVED", "IN_PROGRESS"].includes(activeEmergency.status) },
                  {
                    label: t("arrived"),
                    active:
                      ["ARRIVED", "IN_PROGRESS"].includes(activeEmergency.status) ||
                      activeEmergency.statusHistory.some((event) => event.status === "ARRIVED"),
                  },
                ].map((step) => (
                  <span
                    key={step.label}
                    className={`inline-flex min-h-[40px] items-center rounded-full px-3 py-1 text-sm font-semibold ${
                      step.active ? "bg-primary text-white" : "bg-[#F2F4F7] text-[#5B3B6B]"
                    }`}
                  >
                    {step.label}
                  </span>
                ))}
              </div>

              {activeTracking && liveSharingActive ? (
                <>
                  {activeTracking.survivorLocation || activeTracking.responderLocation ? (
                    <EmergencyLiveMap
                      survivor={activeTracking.survivorLocation}
                      supporter={activeTracking.responderLocation}
                    />
                  ) : (
                    <p className="rounded-control bg-[#F7F5FA] p-4 text-sm text-[#5B3B6B]" role="status">{t("no_live_locations")}</p>
                  )}
                  <div className="grid gap-3 sm:grid-cols-2 text-sm text-[#5B3B6B]">
                    {[activeTracking.survivorLocation, activeTracking.responderLocation].map((point, index) => {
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
                  <button
                    type="button"
                    className="btn btn-emergency min-h-[48px]"
                    onClick={stopEmergencySharing}
                    disabled={emergencyActionBusy}
                  >
                    {emergencyActionBusy ? t("saving") : t("stop_sharing")}
                  </button>
                </>
              ) : (
                <p className="rounded-control bg-[#F7F5FA] p-4 text-sm text-[#5B3B6B]" role="status">
                  {activeTracking?.expired || activeTracking?.survivorSharingStoppedAt || activeTracking?.responderSharingStoppedAt
                    ? t("location_sharing_off")
                    : t("no_live_locations")}
                </p>
              )}
              {activeEmergency.canStartTracking && ["RECEIVED", "ASSIGNED", "EN_ROUTE"].includes(activeEmergency.status) && (
                <div className="rounded-card border border-[#E6DDF1] bg-[#FAF8FC] p-4 space-y-3">
                  <p className="font-semibold text-ink">{t("share_location_question")}</p>
                  <p className="text-sm text-[#5B3B6B]">{t("share_location_explanation")} {t("location_permission")}</p>
                  <button
                    type="button"
                    className="btn btn-primary min-h-[48px]"
                    onClick={startEmergencySharing}
                    disabled={emergencyActionBusy}
                  >
                    {emergencyActionBusy ? t("getting_location") : t("share_live_location")}
                  </button>
                </div>
              )}
              {locationError && <p className="text-sm text-[#7A1F1A]" role="alert">{locationError}</p>}
              {emergencyError && <p className="text-sm text-[#7A1F1A]" role="alert">{emergencyError}</p>}
              {activeEmergency.referralId && (!liveSharingActive || locationError) && (
                <EmergencyLocationFallback
                  reference={reference.trim()}
                  code={code.trim()}
                  referralId={activeEmergency.referralId}
                  initialLandmark={activeEmergency.locationText}
                  onSaved={() => void loadEmergency(reference.trim(), code.trim())}
                />
              )}
            </section>
          )}

          <div id="notifications" className="card p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-semibold text-ink">{t("notifications_title")}</h2>
              </div>
              {notifications.some((notification) => !notification.isRead) && (
                <span className="inline-flex rounded-full bg-emergency-soft px-2 py-0.5 text-xs font-bold text-emergency">
                  {notifications.filter((notification) => !notification.isRead).length} unread
                </span>
              )}
              {notifications.some((notification) => !notification.isRead) && (
                <button type="button" className="btn btn-secondary min-h-[40px] py-2" onClick={markNotificationsRead}>Mark read</button>
              )}
            </div>
            {notifications.length === 0 ? (
              <p className="text-sm text-[#5B3B6B]">{t("no_notifications")}</p>
            ) : (
              <div className="space-y-3">
                {notifications.map((n) => (
                  <div key={n.id} className={`rounded-card border p-4 ${n.isRead ? "border-border bg-[#FAFAF8]" : "border-[#7CE7E7] bg-primary-soft"}`}>
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-semibold text-ink">{n.title}</p>
                      <span className="text-xs text-[#5B3B6B] whitespace-nowrap">{new Date(n.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-[#5B3B6B] mt-1">{n.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-ink">{t("secure_chat")}</h2>
                <p className="text-sm text-[#5B3B6B] mt-1">{t("secure_chat_hint")}</p>
              </div>
              <button type="button" className="btn btn-secondary min-h-[40px] py-2" onClick={toggleNotifications} disabled={prefSaving}>
                {notificationsEnabled ? "Stop notifications" : "Enable notifications"}
              </button>
            </div>

            <div className="rounded-card border border-[#F0D68A] bg-warning-soft p-4 text-sm text-ink space-y-1">
              <p className="font-semibold">Not an emergency service</p>
              <p>This secure chat is not monitored 24/7 and is not an emergency dispatch service. If you are in danger, contact a trusted person or local emergency services if it is safe to do so.</p>
              <p className="text-[#5B3B6B]">Expected response time (prototype): within staffed hours. Staffed hours are set by each institution (not configured in this demo).</p>
            </div>

            {chatError && <div className="rounded-card border border-[#F2B8B5] bg-emergency-soft p-3 text-sm text-[#7A1F1A]" role="alert">{chatError}</div>}
            {conversations.map((conv) => {
              const pausedOrClosed = conv.conversationStatus === "PAUSED" || conv.conversationStatus === "CLOSED";
              return (
              <div key={conv.referralId} className="rounded-card border border-border p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-ink">{conv.institutionName}</p>
                    <p className="text-xs text-[#5B3B6B] mt-1">Conversation: {conv.conversationStatus?.replaceAll("_", " ").toLowerCase() || "open"}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(conv.status)}`}>{statusLabel(conv.status)}</span>
                    {conv.conversationStatus === "PAUSED" ? (
                      <button type="button" className="btn btn-secondary min-h-[36px] py-1 px-3 text-sm" onClick={() => setConversation(conv.referralId, "resume")}>Resume</button>
                    ) : conv.conversationStatus !== "CLOSED" ? (
                      <button type="button" className="btn btn-secondary min-h-[36px] py-1 px-3 text-sm" onClick={() => setConversation(conv.referralId, "pause")}>Pause</button>
                    ) : null}
                  </div>
                </div>
                <div className="space-y-2 max-h-[320px] overflow-auto pr-1">
                  {conv.messages.length === 0 ? (
                    <p className="text-sm text-[#5B3B6B]">{t("no_messages")}</p>
                  ) : conv.messages.map((m) => {
                    const mine = m.senderType === "SURVIVOR";
                    return (
                      <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[85%] rounded-card px-3 py-2 text-sm ${mine ? "bg-primary text-white" : m.senderType === "SYSTEM" ? "bg-[#F2F4F7] text-[#3F3350]" : "bg-[#EAFEFE] text-ink"}`}>
                          <p className={`text-xs mb-1 ${mine ? "text-white/80" : "text-[#5B3B6B]"}`}>{mine ? t("you") : m.senderName}</p>
                          <p className="whitespace-pre-wrap break-words">{m.body}</p>
                          <p className={`text-[11px] mt-1 ${mine ? "text-white/70" : "text-[#5B3B6B]"}`}>{new Date(m.createdAt).toLocaleString()}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex gap-2 items-end">
                  <label className="sr-only" htmlFor={`msg-${conv.referralId}`}>{t("type_message")}</label>
                  <textarea
                    id={`msg-${conv.referralId}`}
                    className="input min-h-[72px]"
                    value={chatInputs[conv.referralId] || ""}
                    onChange={(e) => setChatInputs((p) => ({ ...p, [conv.referralId]: e.target.value }))}
                    placeholder={pausedOrClosed ? "Conversation is paused/closed. Resume to send a message." : t("type_message")}
                    maxLength={2000}
                    disabled={pausedOrClosed}
                  />
                  <button type="button" className="btn btn-primary shrink-0" onClick={() => sendMessage(conv.referralId)} disabled={pausedOrClosed || sending === conv.referralId || !(chatInputs[conv.referralId] || "").trim()}>
                    {sending === conv.referralId ? "..." : t("send_message")}
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
