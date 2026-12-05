"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/LanguageProvider";
import { LiveTrackingMap, type TrackingSessionDTO } from "@/components/LiveTrackingMap";

type ConfirmationData = {
  reference: string;
  verificationCode: string;
  createdAt?: string;
  reportType?: string;
};

export default function ConfirmationPage() {
  const { t } = useI18n();
  const [data, setData] = useState<ConfirmationData | null>(null);
  const [copied, setCopied] = useState<string>("");
  const [trackingSession, setTrackingSession] = useState<TrackingSessionDTO | null>(null);
  const [trackingChoice, setTrackingChoice] = useState<"asked" | "agreed" | "declined">("asked");
  const [startingTrack, setStartingTrack] = useState(false);
  const [trackError, setTrackError] = useState("");

  useEffect(() => {
    const raw = sessionStorage.getItem("yenederash_last_confirmation");
    if (raw) {
      try {
        setData(JSON.parse(raw));
      } catch {
        setData(null);
      }
    }
  }, []);

  const copy = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      // ignore
    }
  };

  if (!data) {
    return (
      <div className="max-w-[760px] card p-6 space-y-4">
        <h1 className="text-2xl font-bold text-ink">{t("report_submitted")}</h1>
        <p className="text-[#5F5968]">{t("not_found")}</p>
        <Link href="/" className="btn btn-primary no-underline w-fit">{t("go_home")}</Link>
      </div>
    );
  }

  return (
    <div className="max-w-[760px]">
      <div className="card p-6 sm:p-8 space-y-5">
        <div className="text-4xl" aria-hidden="true">✅</div>
        <p className="text-sm font-bold uppercase tracking-wide text-primary">{t("report_saved")}</p>
        <h1 className="text-[32px] leading-tight font-bold text-ink">{t("report_submitted")}</h1>
        <p className="text-base text-[#5F5968]">{t("success_lead")}</p>

        <div className="rounded-card border border-[#CFE3DC] bg-[#F6FBF9] p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr_auto] gap-2 sm:gap-3 items-center border-b border-[#DBEAE6] pb-3">
            <span className="text-sm font-semibold text-[#5F5968]">{t("reference_label")}</span>
            <span className="font-mono text-lg font-bold tracking-wide break-all text-ink">{data.reference}</span>
            <button type="button" className="btn btn-secondary min-h-[40px] py-2" onClick={() => copy(data.reference, "ref")}>
              {copied === "ref" ? t("copied") : t("copy")}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr_auto] gap-2 sm:gap-3 items-center">
            <span className="text-sm font-semibold text-[#5F5968]">{t("private_code_label")}</span>
            <span className="font-mono text-lg font-bold tracking-wide break-all text-ink">{data.verificationCode}</span>
            <button type="button" className="btn btn-secondary min-h-[40px] py-2" onClick={() => copy(data.verificationCode, "code")}>
              {copied === "code" ? t("copied") : t("copy")}
            </button>
          </div>
        </div>

        <div className="rounded-card border border-[#F0D68A] bg-warning-soft p-4 text-sm text-ink" role="note">
          <p>{t("success_safety")}</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/track"
            className="btn btn-primary no-underline"
            onClick={() => {
              // Store ref for convenience only (not the code). User must enter code.
              // Reference is not placed in the URL to avoid leaking identifiers in history/logs.
              sessionStorage.setItem("yenederash_track_ref", data.reference);
            }}
          >
            {t("track_this_report")}
          </Link>
          <Link href="/" className="btn btn-secondary no-underline">{t("go_home")}</Link>
        </div>

        {data.reportType === "emergency" && (
          <div className="pt-4 border-t border-[#EFEAEF] space-y-4">
            {trackingChoice === "asked" && (
              <div className="rounded-card border border-primary/25 bg-primary-soft/50 p-5 space-y-3">
                <h2 className="text-lg font-bold text-ink">Share your live location with your supporter?</h2>
                <p className="text-sm text-[#5F5968]">
                  Optional. Only your assigned supporter can see your live location. You can stop sharing at any time, and positions are deleted when help arrives or after 1 hour.
                </p>
                {trackError && <p className="text-sm text-emergency font-medium">{trackError}</p>}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={startingTrack}
                    className="btn btn-primary py-2 px-4 min-h-[44px] text-sm"
                    onClick={async () => {
                      setStartingTrack(true);
                      setTrackError("");
                      try {
                        const res = await fetch("/api/tracking/reporter", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            reference: data.reference,
                            code: data.verificationCode,
                            action: "start",
                          }),
                        });
                        const json = await res.json();
                        if (!res.ok || !json.ok) throw new Error(json.message || "Could not start live sharing.");
                        setTrackingSession(json.session);
                        setTrackingChoice("agreed");
                      } catch (err) {
                        setTrackError(err instanceof Error ? err.message : "Could not start live sharing.");
                      } finally {
                        setStartingTrack(false);
                      }
                    }}
                  >
                    {startingTrack ? "Starting..." : "Yes, share my live location"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary py-2 px-4 min-h-[44px] text-sm"
                    onClick={() => setTrackingChoice("declined")}
                  >
                    No, keep location private
                  </button>
                </div>
              </div>
            )}

            {trackingChoice === "declined" && (
              <div className="rounded-card border border-[#E5E1EA] bg-[#FAF8FC] p-4 flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-[#5F5968]">Live location sharing is off.</span>
                <button
                  type="button"
                  className="btn btn-secondary py-1.5 px-3 min-h-[38px] text-xs"
                  onClick={() => setTrackingChoice("asked")}
                >
                  Enable later
                </button>
              </div>
            )}

            {trackingChoice === "agreed" && trackingSession && (
              <LiveTrackingMap
                role="reporter"
                reference={data.reference}
                code={data.verificationCode}
                initialSession={trackingSession}
                onSessionChange={(s) => setTrackingSession(s)}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
