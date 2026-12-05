"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/LanguageProvider";
import { STATUS_KEYS } from "@/lib/i18n";
import { LiveTrackingMap, type TrackingSessionDTO } from "@/components/LiveTrackingMap";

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
  const [trackingSession, setTrackingSession] = useState<TrackingSessionDTO | null>(null);
  const [startingTrack, setStartingTrack] = useState(false);

  useEffect(() => {
    const savedRef = sessionStorage.getItem("yenederash_track_ref");
    if (savedRef) setReference(savedRef);
  }, []);

  const loadMessages = async (ref: string, c: string) => {
    const res = await fetch("/api/reports/messages/list", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference: ref, code: c }),
    });
    const data = await res.json();
    if (res.ok && data.ok) setConversations(data.conversations || []);
  };

  const loadTracking = async (ref: string, c: string) => {
    try {
      const res = await fetch("/api/tracking/reporter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: ref, code: c, action: "status" }),
      });
      const data = await res.json();
      if (res.ok && data.ok) setTrackingSession(data.session ?? null);
    } catch {}
  };

  const loadNotifications = async (ref: string, c: string) => {
    const res = await fetch("/api/reports/notifications", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference: ref, code: c }),
    });
    const data = await res.json();
    if (res.ok && data.ok) setNotifications(data.notifications || []);
  };

  const check = async () => {
    if (loading) return;
    setLoading(true);
    setError("");
    setResult(null);
    setNotifications([]);
    setConversations([]);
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
        loadTracking(reference.trim(), code.trim()),
      ]);
    } catch {
      setError(t("send_failed"));
    } finally {
      setLoading(false);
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
    return "bg-[#F2F4F7] text-[#344054]";
  };

  return (
    <div className="max-w-[860px] space-y-4">
      <Link href="/" className="btn btn-ghost pl-0 no-underline text-[#5F5968]">← {t("back")}</Link>
      <p className="text-sm font-bold uppercase tracking-wide text-primary">{t("track_report")}</p>
      <h1 className="text-[32px] leading-tight font-bold text-ink">{t("track_title")}</h1>
      <p className="text-base text-[#5F5968]">{t("track_lead")}</p>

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
          {trackingSession ? (
            <LiveTrackingMap
              role="reporter"
              reference={reference.trim()}
              code={code.trim()}
              initialSession={trackingSession}
              onSessionChange={(s) => setTrackingSession(s)}
            />
          ) : result.isUrgent ? (
            <div className="card p-5 space-y-3">
              <h2 className="text-lg font-bold text-ink">Share your live location with your supporter?</h2>
              <p className="text-sm text-[#5F5968]">
                Optional. Only your assigned supporter can see your live location, and you can stop sharing anytime.
              </p>
              <button
                type="button"
                disabled={startingTrack}
                className="btn btn-primary py-2 px-4 min-h-[42px] text-sm"
                onClick={async () => {
                  setStartingTrack(true);
                  try {
                    const res = await fetch("/api/tracking/reporter", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        reference: reference.trim(),
                        code: code.trim(),
                        action: "start",
                      }),
                    });
                    const data = await res.json();
                    if (res.ok && data.ok) setTrackingSession(data.session);
                  } finally {
                    setStartingTrack(false);
                  }
                }}
              >
                {startingTrack ? "Starting..." : "Yes, share my live location"}
              </button>
            </div>
          ) : null}

          <div className="card p-5 sm:p-6 space-y-4" aria-live="polite">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm text-[#5F5968]">{t("reference_label")}</p>
                <p className="font-mono text-lg font-bold text-ink">{result.reference}</p>
              </div>
              <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${result.isUrgent ? "bg-emergency-soft text-emergency" : "bg-primary-soft text-primary"}`}>
                {result.isUrgent ? t("urgent_report") : t("standard_report")}
              </span>
            </div>
            <p className="text-sm text-[#5F5968]">{t("submitted_at")}: {new Date(result.createdAt).toLocaleString()}</p>

            <div>
              <h2 className="text-lg font-semibold text-ink mb-3">{t("referral_status")}</h2>
              <div className="space-y-3">
                {result.referrals.map((r) => (
                  <div key={r.id} className="rounded-card border border-border bg-[#FAFAF8] p-4 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-ink">{r.institutionName}</p>
                      <p className="text-sm text-[#5F5968] mt-1">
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

          <div className="card p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-semibold text-ink">{t("notifications_title")}</h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-[#5F5968]">{t("no_notifications")}</p>
            ) : (
              <div className="space-y-3">
                {notifications.map((n) => (
                  <div key={n.id} className="rounded-card border border-border bg-[#FAFAF8] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-semibold text-ink">{n.title}</p>
                      <span className="text-xs text-[#6B6573] whitespace-nowrap">{new Date(n.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-[#5F5968] mt-1">{n.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-ink">{t("secure_chat")}</h2>
                <p className="text-sm text-[#5F5968] mt-1">{t("secure_chat_hint")}</p>
              </div>
              <button type="button" className="btn btn-secondary min-h-[40px] py-2" onClick={toggleNotifications} disabled={prefSaving}>
                {notificationsEnabled ? "Stop notifications" : "Enable notifications"}
              </button>
            </div>

            <div className="rounded-card border border-[#F0D68A] bg-warning-soft p-4 text-sm text-ink space-y-1">
              <p className="font-semibold">Not an emergency service</p>
              <p>This secure chat is not monitored 24/7 and is not an emergency dispatch service. If you are in danger, contact a trusted person or local emergency services if it is safe to do so.</p>
              <p className="text-[#5F5968]">Expected response time (prototype): within staffed hours. Staffed hours are set by each institution (not configured in this demo).</p>
            </div>

            {chatError && <div className="rounded-card border border-[#F2B8B5] bg-emergency-soft p-3 text-sm text-[#7A1F1A]" role="alert">{chatError}</div>}
            {conversations.map((conv) => {
              const pausedOrClosed = conv.conversationStatus === "PAUSED" || conv.conversationStatus === "CLOSED";
              return (
              <div key={conv.referralId} className="rounded-card border border-border p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-ink">{conv.institutionName}</p>
                    <p className="text-xs text-[#6B6573] mt-1">Conversation: {conv.conversationStatus?.replaceAll("_", " ").toLowerCase() || "open"}</p>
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
                    <p className="text-sm text-[#5F5968]">{t("no_messages")}</p>
                  ) : conv.messages.map((m) => {
                    const mine = m.senderType === "SURVIVOR";
                    return (
                      <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[85%] rounded-card px-3 py-2 text-sm ${mine ? "bg-primary text-white" : m.senderType === "SYSTEM" ? "bg-[#F2F4F7] text-[#344054]" : "bg-[#F3EEF8] text-ink"}`}>
                          <p className={`text-xs mb-1 ${mine ? "text-white/80" : "text-[#6B6573]"}`}>{mine ? t("you") : m.senderName}</p>
                          <p className="whitespace-pre-wrap break-words">{m.body}</p>
                          <p className={`text-[11px] mt-1 ${mine ? "text-white/70" : "text-[#6B6573]"}`}>{new Date(m.createdAt).toLocaleString()}</p>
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
