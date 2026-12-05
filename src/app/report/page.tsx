"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";
import { AudioButton } from "@/components/AudioButton";

const VIOLENCE_OPTIONS = [
  { value: "physical", icon: "✋", key: "type_physical" },
  { value: "sexual", icon: "🛡️", key: "type_sexual" },
  { value: "emotional", icon: "💬", key: "type_emotional" },
  { value: "economic", icon: "💰", key: "type_economic" },
  { value: "digital", icon: "📱", key: "type_digital" },
  { value: "harmful-traditional", icon: "⚠️", key: "type_harmful" },
  { value: "stalking", icon: "👁️", key: "type_stalking" },
  { value: "not-sure", icon: "❓", key: "type_not_sure" },
] as const;

const DESTINATIONS = [
  { value: "one-stop-center", icon: "🏥", key: "dest_osc", subKey: "dest_osc_sub" },
  { value: "police", icon: "🛡️", key: "dest_police", subKey: "dest_police_sub" },
] as const;

export default function ReportPage() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [violenceTypes, setViolenceTypes] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [locationText, setLocationText] = useState("");
  const [gpsLat, setGpsLat] = useState<number | null>(null);
  const [gpsLng, setGpsLng] = useState<number | null>(null);
  const [gpsStatus, setGpsStatus] = useState("");
  const [destinations, setDestinations] = useState<string[]>(["one-stop-center"]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [destError, setDestError] = useState("");

  const toggleViolence = (value: string) => {
    setViolenceTypes((prev) => {
      if (value === "not-sure") {
        return prev.includes("not-sure") ? [] : ["not-sure"];
      }
      const withoutNotSure = prev.filter((v) => v !== "not-sure");
      return withoutNotSure.includes(value)
        ? withoutNotSure.filter((v) => v !== value)
        : [...withoutNotSure, value];
    });
  };

  const toggleDestination = (value: string) => {
    setDestinations((prev) => prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]);
    setDestError("");
  };

  const getGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus(t("location_unavailable"));
      return;
    }
    setGpsStatus(t("getting_location"));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLat(pos.coords.latitude);
        setGpsLng(pos.coords.longitude);
        setGpsStatus(t("location_added"));
      },
      () => setGpsStatus(t("location_unavailable")),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const selectedViolenceLabels = useMemo(() => {
    const vals = violenceTypes.length > 0 ? violenceTypes : ["not-sure"];
    return vals.map((v) => t(VIOLENCE_OPTIONS.find((o) => o.value === v)?.key || "type_not_sure")).join(", ");
  }, [violenceTypes, t]);

  const selectedDestinationLabels = useMemo(() => {
    return destinations.map((d) => t(DESTINATIONS.find((o) => o.value === d)?.key || d)).join(", ");
  }, [destinations, t]);

  const goToStep3 = () => {
    if (destinations.length === 0) {
      // shouldn't happen here, but guard
    }
    setStep(3);
  };

  const submit = async () => {
    if (loading) return;
    if (destinations.length === 0) {
      setDestError(t("destination_required"));
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportType: "standard",
          isUrgent: false,
          language: lang,
          violenceTypes: violenceTypes.length > 0 ? violenceTypes : ["not-sure"],
          description,
          locationText,
          gpsLat,
          gpsLng,
          destinations,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.message || "send_failed");
      sessionStorage.setItem("yenederash_last_confirmation", JSON.stringify({
        reference: data.reference,
        verificationCode: data.verificationCode,
        createdAt: data.createdAt,
        reportType: "standard",
      }));
      router.push("/confirmation");
    } catch {
      setError(t("send_failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[860px] space-y-4">
      <Link href="/" className="btn btn-ghost pl-0 no-underline text-[#5F5968]">← {t("back")}</Link>
      <p className="text-sm font-bold uppercase tracking-wide text-primary">{t("report_violence")}</p>
      <h1 className="text-[32px] leading-tight font-bold text-ink">{t("report_title")}</h1>
      <p className="text-base text-[#5F5968]">{t("report_lead")}</p>

      {/* Stepper */}
      <div className="flex flex-wrap gap-2" aria-label={t("step_of", { current: step, total: 3 })}>
        {[
          { n: 1, key: "step_1_short" },
          { n: 2, key: "step_2_short" },
          { n: 3, key: "step_3_short" },
        ].map((s) => (
          <div key={s.n} className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold ${step === s.n ? "bg-primary-soft text-primary" : "bg-[#ECEAEF] text-[#5F5968]"}`}>
            <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${step === s.n ? "bg-primary text-white" : "bg-[#D8D6D1] text-[#555]"}`}>{s.n}</span>
            <span>{t(s.key)}</span>
          </div>
        ))}
      </div>

      {step === 1 && (
        <div className="card p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-start gap-2 mb-1">
              <span className="field-label mb-0" id="violence-label">{t("what_happened")}</span>
              <AudioButton textKey="what_happened" />
            </div>
            <p className="field-hint">{t("what_happened_hint")}</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3" role="group" aria-labelledby="violence-label">
              {VIOLENCE_OPTIONS.map((opt) => {
                const checked = violenceTypes.includes(opt.value);
                return (
                  <label key={opt.value} className={`relative flex min-h-[96px] cursor-pointer flex-col gap-2 rounded-card border p-4 ${checked ? "border-[#8FBFB2] bg-[#F2F9F7] shadow-[inset_0_0_0_1px_#8FBFB2]" : "border-border bg-[#FBFAFC]"}`}>
                    <input
                      type="checkbox"
                      className="absolute top-3 right-3 h-[18px] w-[18px]"
                      checked={checked}
                      onChange={() => toggleViolence(opt.value)}
                    />
                    <span className="text-2xl leading-none" aria-hidden="true">{opt.icon}</span>
                    <span className="text-sm font-semibold pr-5 text-ink">{t(opt.key)}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-start gap-2 mb-1">
              <label htmlFor="reportDescription" className="field-label mb-0">{t("tell_more")}</label>
              <AudioButton textKey="tell_more" />
            </div>
            <p className="field-hint">{t("tell_more_hint")}</p>
            <textarea id="reportDescription" className="input min-h-[120px]" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={4000} placeholder={t("write_here")} />
          </div>

          <div className="pt-2">
            <button type="button" className="btn btn-primary" onClick={() => setStep(2)}>{t("next")} →</button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="card p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-start gap-2 mb-1">
              <label htmlFor="reportLocation" className="field-label mb-0">{t("where_happened")}</label>
              <AudioButton textKey="where_happened" />
            </div>
            <p className="field-hint">{t("location_hint")}</p>
            <input id="reportLocation" className="input" value={locationText} onChange={(e) => setLocationText(e.target.value)} maxLength={200} placeholder={t("location_placeholder")} />
          </div>

          <div>
            <div className="flex items-start gap-2 mb-1">
              <span className="field-label mb-0">{t("share_gps")}</span>
              <AudioButton textKey="share_gps" />
            </div>
            <p className="field-hint">{t("gps_hint")}</p>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="btn btn-primary" onClick={getGps}>
                <span aria-hidden="true">📍</span>{t("use_my_location")}
              </button>
              {gpsLat != null && gpsLng != null ? (
                <span className="text-sm text-[#2F6B4F] font-medium" aria-live="polite">
                  {t("location_added")} ({gpsLat.toFixed(4)}, {gpsLng.toFixed(4)})
                </span>
              ) : (
                <span className="text-sm text-[#5F5968]" aria-live="polite">{gpsStatus}</span>
              )}
            </div>
          </div>

          <div className="rounded-card border border-[#C9DEEC] bg-info-soft p-4 text-sm text-ink">
            <p>{t("privacy_reminder")}</p>
          </div>

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
            <button type="button" className="btn btn-secondary" onClick={() => setStep(1)}>← {t("back")}</button>
            <button type="button" className="btn btn-primary" onClick={goToStep3}>{t("next")} →</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="card p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-start gap-2 mb-1">
              <span className="field-label mb-0" id="dest-label">{t("who_receives")}</span>
              <AudioButton textKey="who_receives" />
            </div>
            <p className="field-hint">{t("who_receives_hint")}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3" role="group" aria-labelledby="dest-label">
              {DESTINATIONS.map((opt) => {
                const checked = destinations.includes(opt.value);
                return (
                  <label key={opt.value} className={`relative flex min-h-[96px] cursor-pointer flex-col gap-2 rounded-card border p-4 ${checked ? "border-[#8FBFB2] bg-[#F2F9F7] shadow-[inset_0_0_0_1px_#8FBFB2]" : "border-border bg-[#FBFAFC]"}`}>
                    <input type="checkbox" className="absolute top-3 right-3 h-[18px] w-[18px]" checked={checked} onChange={() => toggleDestination(opt.value)} />
                    <span className="text-2xl leading-none" aria-hidden="true">{opt.icon}</span>
                    <span className="text-sm font-semibold pr-5 text-ink">{t(opt.key)}</span>
                    <span className="text-sm text-[#5F5968] pr-5">{t(opt.subKey)}</span>
                  </label>
                );
              })}
            </div>
            {destError && <p className="mt-2 text-sm text-emergency" role="alert">{destError}</p>}
          </div>

          <div>
            <div className="flex items-start gap-2 mb-1">
              <span className="field-label mb-0">{t("review_title")}</span>
              <AudioButton textKey="review_title" />
            </div>
            <p className="field-hint">{t("review_hint")}</p>
            <div className="rounded-card border border-[#E6E4DF] bg-[#FAFAF8] p-4">
              <ReviewRow label={t("field_report_type")} value={t("standard_report")} />
              <ReviewRow label={t("field_violence_types")} value={selectedViolenceLabels} />
              <ReviewRow label={t("field_description")} value={description.trim() || t("none")} />
              <ReviewRow label={t("field_location")} value={locationText.trim() || t("none")} />
              <ReviewRow label={t("field_gps")} value={gpsLat != null && gpsLng != null ? `${gpsLat.toFixed(5)}, ${gpsLng.toFixed(5)}` : t("none")} />
              <ReviewRow label={t("field_destinations")} value={selectedDestinationLabels || t("none")} last />
            </div>
          </div>

          <div className="rounded-card border border-[#C9DEEC] bg-info-soft p-4 text-sm text-ink">
            <p>{t("consent_note")}</p>
          </div>

          {error && (
            <div className="rounded-card border border-[#F2B8B5] bg-emergency-soft p-4 text-sm text-[#7A1F1A]" role="alert">
              {error}
            </div>
          )}

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
            <button type="button" className="btn btn-secondary" onClick={() => setStep(2)}>← {t("back")}</button>
            <button type="button" className="btn btn-primary" onClick={submit} disabled={loading}>
              {loading ? t("sending") : t("submit_report")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ReviewRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <div className={`py-2 grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-1 sm:gap-3 ${last ? "" : "border-b border-[#ECEAE7]"}`}>
      <span className="text-sm text-[#5F5968]">{label}</span>
      <span className="text-sm font-medium text-ink whitespace-pre-wrap break-words">{value}</span>
    </div>
  );
}
