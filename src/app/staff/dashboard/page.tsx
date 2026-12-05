"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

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
    violenceTypes: string[];
    description: string;
    locationText: string;
    gpsLat: number | null;
    gpsLng: number | null;
    createdAt: string;
    language: string;
  };
};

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

function statusClass(status: string) {
  if (status === "ACKNOWLEDGED" || status === "ACCEPTED" || status === "COMPLETED") return "bg-success-soft text-[#085D3A]";
  if (status === "DELIVERY_FAILED") return "bg-emergency-soft text-emergency";
  if (status === "UNDER_REVIEW" || status === "AWAITING_ACTION" || status === "PENDING_DELIVERY" || status === "DELIVERED") return "bg-warning-soft text-warning";
  return "bg-[#F2F4F7] text-[#344054]";
}

export default function StaffDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<StaffUser | null>(null);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ackLoading, setAckLoading] = useState<string | null>(null);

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

      const refRes = await fetch("/api/staff/referrals", { cache: "no-store" });
      const refData = await refRes.json();
      if (!refRes.ok || !refData.ok) {
        setError(refData.message || "Could not load referrals.");
        return;
      }
      setReferrals(refData.referrals);
    } catch {
      setError("Could not load dashboard.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => { load(); }, [load]);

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
    } catch {
      setError("Could not acknowledge referral.");
    } finally {
      setAckLoading(null);
    }
  };

  const logout = async () => {
    await fetch("/api/staff/logout", { method: "POST" });
    router.push("/staff/login");
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-primary">Institution dashboard</p>
          <h1 className="text-[32px] leading-tight font-bold text-ink">Referrals</h1>
          {user && (
            <p className="text-base text-[#5F5968] mt-1">
              Signed in as <span className="font-semibold text-ink">{user.name}</span> — {user.institution.name}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn btn-secondary" onClick={load}>Refresh</button>
          <button type="button" className="btn btn-secondary" onClick={logout}>Sign out</button>
        </div>
      </div>

      <div className="rounded-card border border-[#C9DEEC] bg-info-soft p-4 text-sm text-ink">
        <p><span className="font-semibold">Prototype note:</span> You see only referrals for your institution. Only survivor-approved fields are shown. Acknowledgment records who and when.</p>
      </div>

      {error && <div className="rounded-card border border-[#F2B8B5] bg-emergency-soft p-4 text-sm text-[#7A1F1A]" role="alert">{error}</div>}

      {loading ? (
        <div className="card p-6 text-[#5F5968]">Loading referrals...</div>
      ) : referrals.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-lg font-semibold text-ink">No referrals yet</p>
          <p className="text-[#5F5968] mt-1">When a survivor submits a report to your institution, it will appear here.</p>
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
                  <p className="text-sm text-[#5F5968]">
                    Submitted: {new Date(r.report.createdAt).toLocaleString()} · Type: {r.report.reportType === "EMERGENCY" ? "Emergency" : "Standard"} · Language: {r.report.language.toUpperCase()}
                  </p>
                </div>
                <div>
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
                    <div className="text-sm text-[#5F5968] text-right">
                      <p className="font-semibold text-[#085D3A]">Acknowledged</p>
                      <p>{r.acknowledgedBy || "Staff"}</p>
                      <p>{r.acknowledgedAt ? new Date(r.acknowledgedAt).toLocaleString() : ""}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <Field label="What happened" value={r.report.violenceTypes.join(", ") || "Not sure"} />
                <Field label="Location (optional)" value={r.report.locationText || "Not provided"} />
                <Field label="GPS (optional)" value={r.report.gpsLat != null && r.report.gpsLng != null ? `${r.report.gpsLat.toFixed(5)}, ${r.report.gpsLng.toFixed(5)}` : "Not provided"} />
                <Field label="Details (optional)" value={r.report.description || "No details provided"} />
              </div>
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
      <p className="text-xs font-semibold uppercase tracking-wide text-[#6B6573] mb-1">{label}</p>
      <p className="text-sm text-ink whitespace-pre-wrap break-words">{value}</p>
    </div>
  );
}
