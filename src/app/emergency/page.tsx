"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";
import { AudioButton } from "@/components/AudioButton";

export default function EmergencyPage() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [locationText, setLocationText] = useState("");
  const [note, setNote] = useState("");
  const [gpsLat, setGpsLat] = useState<number | null>(null);
  const [gpsLng, setGpsLng] = useState<number | null>(null);
  const [gpsStatus, setGpsStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

  const submit = async () => {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportType: "emergency",
          isUrgent: true,
          language: lang,
          violenceTypes: ["not-sure"],
          description: note,
          locationText,
          gpsLat,
          gpsLng,
          destinations: ["one-stop-center"],
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.message || t("send_failed"));
        return;
      }
      sessionStorage.setItem("yenederash_last_confirmation", JSON.stringify({
        reference: data.reference,
        verificationCode: data.verificationCode,
        createdAt: data.createdAt,
        reportType: "emergency",
        referralId: data.referralId,
        locationText,
      }));
      router.push("/confirmation");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t("send_failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[760px] space-y-4">
      <Link href="/" className="btn btn-ghost pl-0 no-underline text-[#5B3B6B]">← {t("back")}</Link>
      <p className="text-sm font-bold uppercase tracking-wide text-emergency">{t("urgent")}</p>
      <h1 className="text-[32px] leading-tight font-bold text-ink">{t("emergency_title")}</h1>
      <p className="text-base text-[#5B3B6B]">{t("emergency_lead")}</p>

      <div className="card p-5 sm:p-6 space-y-5">
        <div>
          <div className="flex items-start gap-2 mb-1">
            <label htmlFor="emergencyLocation" className="field-label mb-0">{t("where_are_you")}</label>
            <AudioButton textKey="where_are_you" />
          </div>
          <p className="field-hint">{t("location_hint")}</p>
          <input id="emergencyLocation" className="input" value={locationText} onChange={(e) => setLocationText(e.target.value)} maxLength={200} placeholder={t("location_placeholder")} />
        </div>

        <div>
          <div className="flex items-start gap-2 mb-1">
            <span className="field-label mb-0">{t("share_gps")}</span>
            <AudioButton textKey="share_gps" />
          </div>
          <p className="field-hint">{t("gps_hint")}</p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-secondary" onClick={getGps}>
              <span aria-hidden="true">📍</span>{t("use_my_location")}
            </button>
            <span className="text-sm text-[#5B3B6B]" aria-live="polite">{gpsStatus}</span>
          </div>
        </div>

        <div>
          <div className="flex items-start gap-2 mb-1">
            <label htmlFor="emergencyNote" className="field-label mb-0">{t("anything_else")}</label>
            <AudioButton textKey="anything_else" />
          </div>
          <textarea id="emergencyNote" className="input min-h-[110px]" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder={t("optional_empty")} />
        </div>

        <div className="rounded-card border border-[#F0D68A] bg-warning-soft p-4 text-sm text-ink" role="note">
          <p>{t("emergency_notice")}</p>
        </div>

        {error && (
          <div className="rounded-card border border-[#F2B8B5] bg-emergency-soft p-4 text-sm text-[#7A1F1A]" role="alert">
            {error}
          </div>
        )}

        <div className="pt-2">
          <button type="button" className="btn btn-emergency w-full sm:w-auto" onClick={submit} disabled={loading}>
            {loading ? t("sending") : t("send_urgent_request")}
          </button>
        </div>
      </div>
    </div>
  );
}
