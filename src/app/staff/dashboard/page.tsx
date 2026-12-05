"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { NotificationBell } from "@/components/NotificationBell";

type StaffUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  institution: { id: string; name: string; type: string };
};

type Referral = {
  id: string;
  status: string;
  createdAt: string;
  acknowledgedAt: string | null;
  acknowledgedBy: string | null;
  report: {
    id: string;
    reference: string;
    reportType: string;
    isUrgent: boolean;
    reportingType: string;
    violenceTypes: string[];
    description: string;
    incidentDate: string | null;
    incidentTime: string;
    ongoingIncident: boolean;
    locationText: string;
    region: string;
    city: string;
    zone: string;
    woreda: string;
    kebele: string;
    gpsLat: number | null;
    gpsLng: number | null;
    survivorName: string;
    survivorAge: number | null;
    survivorPhone: string;
    safeContact: string;
    perpetratorRelationship: string;
    perpetratorName: string;
    perpetratorDetails: string;
    supportRequired: string[];
    evidence: { id: string; originalName: string; mimeType: string; size: number; createdAt: string }[];
    createdAt: string;
    language: string;
  };
};

type NotificationItem = { id: string; type: string; title: string; body: string; isRead: boolean; createdAt: string; referralId: string | null };
type MessageItem = { id: string; senderType: string; senderName: string; body: string; createdAt: string };

const STATUS_LABELS: Record<string, string> = {
  PENDING_DELIVERY: "Pending delivery",
  DELIVERED: "Delivered",
  ACKNOWLEDGED: "Acknowledged",
  ACCEPTED: "Accepted",
  UNDER_REVIEW: "Under review",
  REFERRED: "Referred to another service",
  AWAITING_ACTION: "Awaiting action",
  COMPLETED: "Completed",
  CLOSED: "Closed",
  DELIVERY_FAILED: "Delivery failed",
};

const REPORTING_LABELS: Record<string, string> = {
  self: "Myself",
  witness: "Witness",
  "someone-else": "On behalf of someone else",
  anonymous: "Anonymous",
};

const SUPPORT_LABELS: Record<string, string> = {
  police: "Police",
  medical: "Medical care",
  legal: "Legal support",
  shelter: "Shelter",
  counseling: "Counselling",
};

function listValues(values: (string | number | null | undefined)[]): string {
  return values.filter((value) => value !== null && value !== undefined && String(value).trim() !== "").join(" · ");
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function statusClass(status: string) {
  if (status === "ACKNOWLEDGED" || status === "ACCEPTED" || status === "COMPLETED") return "bg-success-soft text-[#085D3A]";
  if (status === "DELIVERY_FAILED") return "bg-emergency-soft text-emergency";
  if (status === "UNDER_REVIEW" || status === "AWAITING_ACTION" || status === "PENDING_DELIVERY" || status === "DELIVERED") return "bg-warning-soft text-warning";
  return "bg-[#F2F4F7] text-[#3F3350]";
}

export default function StaffDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<StaffUser | null>(null);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ackLoading, setAckLoading] = useState<string | null>(null);
  const [openChat, setOpenChat] = useState<Record<string, boolean>>({});
  const [messages, setMessages] = useState<Record<string, MessageItem[]>>({});
  const [chatInputs, setChatInputs] = useState<Record<string, string>>({});
  const [chatSending, setChatSending] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const meRes = await fetch("/api/staff/me", { cache: "no-store" });
      const meData = await meRes.json();
      if (!meRes.ok || !meData.ok) {
        router.push("/staff/login");
        return;
      }
      setUser(meData.user);

      const [refRes, notifRes] = await Promise.all([
        fetch("/api/staff/referrals", { cache: "no-store" }),
        fetch("/api/staff/notifications", { cache: "no-store" }),
      ]);
      const refData = await refRes.json();
      const notifData = await notifRes.json();
      if (!refRes.ok || !refData.ok) {
        setError(refData.message || "Could not load referrals.");
        return;
      }
      setReferrals(refData.referrals);
      if (notifRes.ok && notifData.ok) setNotifications(notifData.notifications || []);
    } catch {
      setError("Could not load dashboard.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!user) return;
    const interval = window.setInterval(() => {
      void fetch("/api/staff/notifications", { cache: "no-store" })
        .then((response) => response.json())
        .then((data) => {
          if (data.ok) setNotifications(data.notifications || []);
        })
        .catch(() => undefined);
    }, 10000);
    return () => window.clearInterval(interval);
  }, [user]);

  const loadMessages = async (referralId: string) => {
    const res = await fetch(`/api/staff/referrals/${referralId}/messages`, { cache: "no-store" });
    const data = await res.json();
    if (res.ok && data.ok) setMessages((p) => ({ ...p, [referralId]: data.messages || [] }));
  };

  const toggleChat = async (referralId: string) => {
    const next = !openChat[referralId];
    setOpenChat((p) => ({ ...p, [referralId]: next }));
    if (next) await loadMessages(referralId);
  };

  const acknowledge = async (id: string) => {
    setAckLoading(id);
    try {
      const res = await fetch(`/api/staff/referrals/${id}/acknowledge`, { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.message || "Could not acknowledge referral.");
        return;
      }
      await load();
      if (openChat[id]) await loadMessages(id);
    } catch {
      setError("Could not acknowledge referral.");
    } finally {
      setAckLoading(null);
    }
  };

  const sendMessage = async (referralId: string) => {
    const text = (chatInputs[referralId] || "").trim();
    if (!text || chatSending) return;
    setChatSending(referralId);
    try {
      const res = await fetch(`/api/staff/referrals/${referralId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: text }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.message || "Could not send message.");
        return;
      }
      setChatInputs((p) => ({ ...p, [referralId]: "" }));
      await loadMessages(referralId);
    } catch {
      setError("Could not send message.");
    } finally {
      setChatSending(null);
    }
  };

  const markNotificationsRead = async () => {
    await fetch("/api/staff/notifications/read", { method: "POST" });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const logout = async () => {
    await fetch("/api/staff/logout", { method: "POST" });
    router.push("/staff/login");
    router.refresh();
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-primary">Institution dashboard</p>
          <h1 className="text-[32px] leading-tight font-bold text-ink">Referrals</h1>
          {user && (
            <p className="text-base text-[#5B3B6B] mt-1">
              Signed in as <span className="font-semibold text-ink">{user.name}</span> — {user.institution.name}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <NotificationBell count={unreadCount} href="#staff-notifications" label="Notifications" />
          <button type="button" className="btn btn-emergency" onClick={() => router.push("/staff/emergency")}>Emergency responses</button>
          {user?.role === "ADMIN" && (
            <>
              <button type="button" className="btn btn-secondary" onClick={() => router.push("/staff/support")}>Support directory</button>
              <button type="button" className="btn btn-secondary" onClick={() => router.push("/staff/education")}>Safety Education</button>
            </>
          )}
          <button type="button" className="btn btn-secondary" onClick={logout}>Sign out</button>
        </div>
      </div>

      <div className="rounded-card border border-[#C9DEEC] bg-info-soft p-4 text-sm text-ink">
        <p><span className="font-semibold">Prototype note:</span> You see only referrals for your institution. Only survivor-approved fields are shown. Acknowledgment records who and when. Messages are secure case communication.</p>
      </div>

      {error && <div className="rounded-card border border-[#F2B8B5] bg-emergency-soft p-4 text-sm text-[#7A1F1A]" role="alert">{error}</div>}

      <section id="staff-notifications" className="card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink">Notifications</h2>
          {unreadCount > 0 && <span className="inline-flex rounded-full bg-emergency-soft px-2 py-0.5 text-xs font-bold text-emergency">{unreadCount} unread</span>}
          {unreadCount > 0 && <button type="button" className="btn btn-secondary min-h-[40px] py-2" onClick={markNotificationsRead}>Mark all read</button>}
        </div>
        {notifications.length === 0 ? (
          <p className="text-sm text-[#5B3B6B]">No notifications.</p>
        ) : (
          <div className="space-y-2 max-h-[260px] overflow-auto pr-1">
            {notifications.slice(0, 10).map((n) => (
              <div key={n.id} className={`rounded-card border p-3 ${n.isRead ? "border-border bg-[#FAFAF8]" : "border-[#7CE7E7] bg-primary-soft"}`}>
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-ink">{n.title}</p>
                  <span className="text-xs text-[#5B3B6B] whitespace-nowrap">{new Date(n.createdAt).toLocaleString()}</span>
                </div>
                <p className="text-sm text-[#5B3B6B] mt-1">{n.body}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {loading ? (
        <div className="card p-6 text-[#5B3B6B]">Loading referrals...</div>
      ) : referrals.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-lg font-semibold text-ink">No referrals yet</p>
          <p className="text-[#5B3B6B] mt-1">When a survivor submits a report to your institution, it will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {referrals.map((r) => (
            <article key={r.id} className="card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-ink font-mono">{r.report.reference}</h2>
                    {r.report.isUrgent && (
                      <span className="inline-flex items-center rounded-full bg-emergency-soft px-2.5 py-1 text-xs font-bold text-emergency">URGENT</span>
                    )}
                    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(r.status)}`}>
                      {STATUS_LABELS[r.status] || r.status}
                    </span>
                  </div>
                  <p className="text-sm text-[#5B3B6B]">
                    Submitted: {new Date(r.report.createdAt).toLocaleString()} · Type: {r.report.reportType === "EMERGENCY" ? "Emergency" : "Standard"} · Language: {r.report.language.toUpperCase()}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {r.status !== "ACKNOWLEDGED" ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => acknowledge(r.id)}
                      disabled={ackLoading === r.id}
                    >
                      {ackLoading === r.id ? "Acknowledging..." : "Acknowledge"}
                    </button>
                  ) : (
                    <div className="text-sm text-[#5B3B6B] text-right">
                      <p className="font-semibold text-[#085D3A]">Acknowledged</p>
                      <p>{r.acknowledgedBy || "Staff"}</p>
                      <p>{r.acknowledgedAt ? new Date(r.acknowledgedAt).toLocaleString() : ""}</p>
                    </div>
                  )}
                  <button type="button" className="btn btn-secondary" onClick={() => toggleChat(r.id)}>
                    {openChat[r.id] ? "Hide messages" : "Messages"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <Field label="Reporting type" value={REPORTING_LABELS[r.report.reportingType] || r.report.reportingType} />
                <Field label="What happened" value={r.report.violenceTypes.join(", ") || "Not sure"} />
                <Field label="Incident date and time" value={listValues([
                  r.report.incidentDate ? new Date(r.report.incidentDate).toLocaleDateString() : "",
                  r.report.incidentTime,
                ]) || "Not provided"} />
                <Field label="Ongoing incident" value={r.report.ongoingIncident ? "Yes" : "No"} />
                <Field label="Location" value={listValues([
                  r.report.kebele,
                  r.report.woreda,
                  r.report.zone,
                  r.report.city,
                  r.report.region,
                ]) || r.report.locationText || "Not provided"} />
                <Field label="GPS (optional)" value={r.report.gpsLat != null && r.report.gpsLng != null ? `${r.report.gpsLat.toFixed(5)}, ${r.report.gpsLng.toFixed(5)}` : "Not provided"} />
                <Field label="Survivor information" value={listValues([
                  r.report.survivorName,
                  r.report.survivorAge != null ? `Age ${r.report.survivorAge}` : "",
                  r.report.survivorPhone,
                  r.report.safeContact,
                ]) || "Not provided"} />
                <Field label="Perpetrator information" value={listValues([
                  r.report.perpetratorRelationship,
                  r.report.perpetratorName,
                  r.report.perpetratorDetails,
                ]) || "Not provided"} />
                <Field label="Support requested" value={r.report.supportRequired.map((item) => SUPPORT_LABELS[item] || item).join(", ") || "Not provided"} />
                <Field label="Details (optional)" value={r.report.description || "No details provided"} />
              </div>

              {r.report.evidence.length > 0 && (
                <div className="rounded-control border border-border bg-[#F3FEFE] p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#5B3B6B] mb-2">Evidence files</p>
                  <ul className="space-y-1">
                    {r.report.evidence.map((item) => (
                      <li key={item.id} className="text-sm">
                        <a
                          href={`/api/staff/evidence/${item.id}`}
                          className="text-primary underline break-all"
                        >
                          {item.originalName}
                        </a>
                        <span className="text-[#5B3B6B]"> ({formatBytes(item.size)})</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {openChat[r.id] && (
                <div className="rounded-card border border-border bg-[#FBFAFC] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-semibold text-ink">Secure case chat</h3>
                  </div>
                  <div className="space-y-2 max-h-[300px] overflow-auto pr-1">
                    {(messages[r.id] || []).length === 0 ? (
                      <p className="text-sm text-[#5B3B6B]">No messages yet.</p>
                    ) : (messages[r.id] || []).map((m) => {
                      const mine = m.senderType === "STAFF";
                      return (
                        <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                          <div className={`max-w-[85%] rounded-card px-3 py-2 text-sm ${mine ? "bg-primary text-white" : m.senderType === "SYSTEM" ? "bg-[#F2F4F7] text-[#3F3350]" : "bg-white border border-border text-ink"}`}>
                            <p className={`text-xs mb-1 ${mine ? "text-white/80" : "text-[#5B3B6B]"}`}>{m.senderName}</p>
                            <p className="whitespace-pre-wrap break-words">{m.body}</p>
                            <p className={`text-[11px] mt-1 ${mine ? "text-white/70" : "text-[#5B3B6B]"}`}>{new Date(m.createdAt).toLocaleString()}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex gap-2 items-end">
                    <textarea
                      className="input min-h-[72px]"
                      value={chatInputs[r.id] || ""}
                      onChange={(e) => setChatInputs((p) => ({ ...p, [r.id]: e.target.value }))}
                      placeholder="Type a secure message to the survivor..."
                      maxLength={2000}
                    />
                    <button type="button" className="btn btn-primary shrink-0" onClick={() => sendMessage(r.id)} disabled={chatSending === r.id || !(chatInputs[r.id] || "").trim()}>
                      {chatSending === r.id ? "..." : "Send"}
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-control border border-[#ECEAEF] bg-[#FAFAF8] p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#5B3B6B] mb-1">{label}</p>
      <p className="text-sm text-ink whitespace-pre-wrap break-words">{value}</p>
    </div>
  );
}
