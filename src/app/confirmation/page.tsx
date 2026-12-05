"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";
import { EmergencyLocationFallback } from "@/components/EmergencyLiveMap";

type ConfirmationData = {
  reference: string;
  verificationCode: string;
  createdAt?: string;
  reportType?: string;
  referralId?: string | null;
  locationText?: string;
};

export default function ConfirmationPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [data, setData] = useState<ConfirmationData | null>(null);
  const [copied, setCopied] = useState<string>("");
  const [evidenceWarning, setEvidenceWarning] = useState(false);
  const [sharingBusy, setSharingBusy] = useState(false);
  const [sharingChoiceMade, setSharingChoiceMade] = useState(false);
  const [sharingError, setSharingError] = useState("");

  useEffect(() => {
    const raw = sessionStorage.getItem("yenederash_last_confirmation");
    if (raw) {
      try {
        setData(JSON.parse(raw));
      } catch {
        setData(null);
      }
    }
    setEvidenceWarning(sessionStorage.getItem("yenederash_evidence_warning") === "1");
    sessionStorage.removeItem("yenederash_evidence_warning");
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

  const shareLiveLocation = async () => {
    if (!data || !data.referralId || sharingBusy) return;
    setSharingBusy(true);
    setSharingError("");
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
          reference: data.reference,
          code: data.verificationCode,
          referralId: data.referralId,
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

      sessionStorage.setItem("yenederash_track_ref", data.reference);
      sessionStorage.setItem("yenederash_track_bootstrap", JSON.stringify({
        reference: data.reference,
        code: data.verificationCode,
      }));
      setSharingChoiceMade(true);
      if (!locationResponse.ok) setSharingError(t("location_unavailable_live"));
      router.push("/track");
    } catch (error) {
      setSharingError(error instanceof Error ? error.message : t("location_unavailable_live"));
    } finally {
      setSharingBusy(false);
    }
  };

  if (!data) {
    return (
      <div className="max-w-[760px] card p-6 space-y-4">
        <h1 className="text-2xl font-bold text-ink">{t("report_submitted")}</h1>
        <p className="text-[#5B3B6B]">{t("not_found")}</p>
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
        <p className="text-base text-[#5B3B6B]">{t("success_lead")}</p>

        <div className="rounded-card border border-[#CFE3DC] bg-[#F6FBF9] p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr_auto] gap-2 sm:gap-3 items-center border-b border-[#DBEAE6] pb-3">
            <span className="text-sm font-semibold text-[#5B3B6B]">{t("reference_label")}</span>
            <span className="font-mono text-lg font-bold tracking-wide break-all text-ink">{data.reference}</span>
            <button type="button" className="btn btn-secondary min-h-[40px] py-2" onClick={() => copy(data.reference, "ref")}>
              {copied === "ref" ? t("copied") : t("copy")}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr_auto] gap-2 sm:gap-3 items-center">
            <span className="text-sm font-semibold text-[#5B3B6B]">{t("private_code_label")}</span>
            <span className="font-mono text-lg font-bold tracking-wide break-all text-ink">{data.verificationCode}</span>
            <button type="button" className="btn btn-secondary min-h-[40px] py-2" onClick={() => copy(data.verificationCode, "code")}>
              {copied === "code" ? t("copied") : t("copy")}
            </button>
          </div>
        </div>

        <div className="rounded-card border border-[#F0D68A] bg-warning-soft p-4 text-sm text-ink" role="note">
          <p>{t("success_safety")}</p>
        </div>

        {evidenceWarning && (
          <div className="rounded-card border border-[#F0D68A] bg-warning-soft p-4 text-sm text-ink" role="alert">
            <p>{t("r_evidence_upload_failed")}</p>
          </div>
        )}

        {data.reportType === "emergency" && (
          <section className="rounded-card border border-[#E6DDF1] bg-[#FAF8FC] p-4 sm:p-5 space-y-4">
            <div>
              <h2 className="text-xl font-bold text-ink">{t("live_tracking_title")}</h2>
              <p className="text-base text-[#5B3B6B] mt-1">{t("share_location_question")}</p>
              <p className="text-sm text-[#5B3B6B] mt-2">{t("share_location_explanation")}</p>
              <p className="text-sm text-[#5B3B6B] mt-2">{t("location_permission")}</p>
            </div>
            {!sharingChoiceMade && (
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  className="btn btn-primary min-h-[48px]"
                  onClick={shareLiveLocation}
                  disabled={sharingBusy || !data.referralId}
                >
                  {sharingBusy ? t("getting_location") : t("share_live_location")}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary min-h-[48px]"
                  onClick={() => {
                    setSharingError("");
                    setSharingChoiceMade(true);
                  }}
                >
                  {t("not_now")}
                </button>
              </div>
            )}
            {sharingError && (
              <p className="text-sm text-[#7A1F1A]" role="alert">{sharingError}</p>
            )}
            {sharingChoiceMade && (
              <p className="text-sm text-[#5B3B6B]" role="status">{t("location_sharing_off")}</p>
            )}
            {data.referralId && (sharingChoiceMade || sharingError) && (
              <EmergencyLocationFallback
                reference={data.reference}
                code={data.verificationCode}
                referralId={data.referralId}
                initialLandmark={data.locationText}
              />
            )}
          </section>
        )}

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
      </div>
    </div>
  );
}
