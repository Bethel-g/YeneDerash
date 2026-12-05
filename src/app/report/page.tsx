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

const REPORTING_OPTIONS = [
  { value: "self", icon: "🙋", key: "r_report_self" },
  { value: "witness", icon: "👁️", key: "r_report_witness" },
  { value: "someone-else", icon: "🤝", key: "r_report_someone_else" },
  { value: "anonymous", icon: "🕶️", key: "r_report_anonymous" },
] as const;

const SUPPORT_OPTIONS = [
  { value: "police", icon: "🛡️", key: "r_support_police" },
  { value: "medical", icon: "🏥", key: "r_support_medical" },
  { value: "legal", icon: "⚖️", key: "r_support_legal" },
  { value: "shelter", icon: "🏠", key: "r_support_shelter" },
  { value: "counseling", icon: "💬", key: "r_support_counseling" },
] as const;

const STEP_KEYS = [
  "r_step1", "r_step2", "r_step3", "r_step4", "r_step5",
  "r_step6", "r_step7", "r_step8", "r_step9",
] as const;

const TOTAL_STEPS = STEP_KEYS.length;
const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [
  "jpg", "jpeg", "png", "webp", "gif", "heic", "heif",
  "mp4", "mov", "webm", "pdf", "txt", "doc", "docx", "xls", "xlsx",
];

type FormState = {
  reportingType: string;
  violenceTypes: string[];
  incidentDate: string;
  incidentTime: string;
  description: string;
  ongoingIncident: boolean;
  region: string;
  city: string;
  zone: string;
  woreda: string;
  kebele: string;
  gpsLat: number | null;
  gpsLng: number | null;
  survivorName: string;
  survivorAge: string;
  survivorPhone: string;
  safeContact: string;
  perpetratorRelationship: string;
  perpetratorName: string;
  perpetratorDetails: string;
  supportRequired: string[];
  consent: boolean;
};

const INITIAL_FORM: FormState = {
  reportingType: "",
  violenceTypes: [],
  incidentDate: "",
  incidentTime: "",
  description: "",
  ongoingIncident: false,
  region: "",
  city: "",
  zone: "",
  woreda: "",
  kebele: "",
  gpsLat: null,
  gpsLng: null,
  survivorName: "",
  survivorAge: "",
  survivorPhone: "",
  safeContact: "",
  perpetratorRelationship: "",
  perpetratorName: "",
  perpetratorDetails: "",
  supportRequired: [],
  consent: false,
};

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function fileExtension(name: string): string {
  const parts = name.split(".");
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : "";
}

export default function ReportPage() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
  const [gpsStatus, setGpsStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [stepError, setStepError] = useState("");
  const [evidenceError, setEvidenceError] = useState("");

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setStepError("");
  };

  const toggleViolence = (value: string) => {
    setStepError("");
    setForm((prev) => {
      if (value === "not-sure") {
        return { ...prev, violenceTypes: prev.violenceTypes.includes("not-sure") ? [] : ["not-sure"] };
      }
      const withoutNotSure = prev.violenceTypes.filter((v) => v !== "not-sure");
      return {
        ...prev,
        violenceTypes: withoutNotSure.includes(value)
          ? withoutNotSure.filter((v) => v !== value)
          : [...withoutNotSure, value],
      };
    });
  };

  const toggleSupport = (value: string) => {
    setStepError("");
    setForm((prev) => ({
      ...prev,
      supportRequired: prev.supportRequired.includes(value)
        ? prev.supportRequired.filter((v) => v !== value)
        : [...prev.supportRequired, value],
    }));
  };

  const getGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus(t("location_unavailable"));
      return;
    }
    setGpsStatus(t("getting_location"));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({ ...prev, gpsLat: pos.coords.latitude, gpsLng: pos.coords.longitude }));
        setGpsStatus(t("location_added"));
      },
      () => setGpsStatus(t("location_unavailable")),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const addFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    setEvidenceError("");
    const next = [...evidenceFiles];

    for (const file of Array.from(incoming)) {
      if (next.length >= MAX_FILES) {
        setEvidenceError(t("r_evidence_limit"));
        break;
      }
      if (file.size > MAX_FILE_SIZE) {
        setEvidenceError(t("r_evidence_size"));
        continue;
      }
      if (!ALLOWED_EXTENSIONS.includes(fileExtension(file.name))) {
        setEvidenceError(t("r_evidence_type"));
        continue;
      }
      const duplicate = next.some(
        (existing) => existing.name === file.name && existing.size === file.size && existing.lastModified === file.lastModified
      );
      if (!duplicate) next.push(file);
    }

    setEvidenceFiles(next);
  };

  const removeFile = (index: number) => {
    setEvidenceFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const selectedViolenceLabels = useMemo(() => {
    const values = form.violenceTypes.length > 0 ? form.violenceTypes : ["not-sure"];
    return values.map((v) => t(VIOLENCE_OPTIONS.find((o) => o.value === v)?.key || "type_not_sure")).join(", ");
  }, [form.violenceTypes, t]);

  const selectedSupportLabels = useMemo(() => {
    return form.supportRequired
      .map((v) => t(SUPPORT_OPTIONS.find((o) => o.value === v)?.key || v))
      .join(", ");
  }, [form.supportRequired, t]);

  const selectedReportingLabel = useMemo(() => {
    return t(REPORTING_OPTIONS.find((o) => o.value === form.reportingType)?.key || "r_report_anonymous");
  }, [form.reportingType, t]);

  const destinationLabels = useMemo(() => {
    const labels: string[] = [];
    if (form.supportRequired.includes("police")) labels.push(t("dest_police"));
    if (form.supportRequired.some((support) => support !== "police")) labels.push(t("dest_osc"));
    return labels;
  }, [form.supportRequired, t]);

  const locationValues = [form.region, form.city, form.zone, form.woreda, form.kebele].filter(Boolean);
  const survivorValues = [
    form.survivorName ? `${t("r_label_name")}: ${form.survivorName}` : "",
    form.survivorAge ? `${t("r_label_age")}: ${form.survivorAge}` : "",
    form.survivorPhone ? `${t("r_label_phone")}: ${form.survivorPhone}` : "",
    form.safeContact ? `${t("r_label_safe_contact")}: ${form.safeContact}` : "",
  ].filter(Boolean);
  const perpetratorValues = [
    form.perpetratorRelationship ? `${t("r_label_relationship")}: ${form.perpetratorRelationship}` : "",
    form.perpetratorName ? `${t("r_label_perp_name")}: ${form.perpetratorName}` : "",
    form.perpetratorDetails ? `${t("r_label_other_details")}: ${form.perpetratorDetails}` : "",
  ].filter(Boolean);

  const validateStep = (current: number): string => {
    if (current === 1 && !form.reportingType) return t("r_reporting_required");
    if (current === 2 && form.violenceTypes.length === 0) return t("r_violence_required");
    if (current === 8 && form.supportRequired.length === 0) return t("r_support_required");
    if (current === 9 && !form.consent) return t("r_consent_required");
    return "";
  };

  const goNext = () => {
    const message = validateStep(step);
    if (message) {
      setStepError(message);
      return;
    }
    setStepError("");
    setStep((prev) => Math.min(TOTAL_STEPS, prev + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goBack = () => {
    setStepError("");
    setError("");
    setStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async () => {
    if (loading) return;
    const message = validateStep(9);
    if (message) {
      setStepError(message);
      return;
    }

    setLoading(true);
    setError("");
    setStepError("");
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportType: "standard",
          isUrgent: form.ongoingIncident,
          language: lang,
          reportingType: form.reportingType,
          violenceTypes: form.violenceTypes,
          description: form.description,
          incidentDate: form.incidentDate,
          incidentTime: form.incidentTime,
          ongoingIncident: form.ongoingIncident,
          locationText: locationValues.join(", "),
          region: form.region,
          city: form.city,
          zone: form.zone,
          woreda: form.woreda,
          kebele: form.kebele,
          gpsLat: form.gpsLat,
          gpsLng: form.gpsLng,
          survivorName: form.survivorName,
          survivorAge: form.survivorAge ? Number(form.survivorAge) : null,
          survivorPhone: form.survivorPhone,
          safeContact: form.safeContact,
          perpetratorRelationship: form.perpetratorRelationship,
          perpetratorName: form.perpetratorName,
          perpetratorDetails: form.perpetratorDetails,
          supportRequired: form.supportRequired,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.message || "send_failed");

      let evidenceFailed = false;
      if (evidenceFiles.length > 0) {
        try {
          const formData = new FormData();
          formData.append("reference", data.reference);
          formData.append("code", data.verificationCode);
          evidenceFiles.forEach((file) => formData.append("files", file));
          const upload = await fetch("/api/reports/evidence", { method: "POST", body: formData });
          if (!upload.ok) evidenceFailed = true;
        } catch {
          evidenceFailed = true;
        }
      }

      sessionStorage.setItem("yenederash_last_confirmation", JSON.stringify({
        reference: data.reference,
        verificationCode: data.verificationCode,
        createdAt: data.createdAt,
        reportType: "standard",
      }));
      if (evidenceFailed) {
        sessionStorage.setItem("yenederash_evidence_warning", "1");
      } else {
        sessionStorage.removeItem("yenederash_evidence_warning");
      }
      router.push("/confirmation");
    } catch {
      setError(t("send_failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[860px] space-y-4">
      <Link href="/" className="btn btn-ghost pl-0 no-underline text-[#5B3B6B]">← {t("back")}</Link>
      <p className="text-sm font-bold uppercase tracking-wide text-primary">{t("report_violence")}</p>
      <h1 className="text-[32px] leading-tight font-bold text-ink">{t("report_title")}</h1>
      <p className="text-base text-[#5B3B6B]">{t("report_lead")}</p>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="text-[#5B3B6B]">{t("step_of", { current: step, total: TOTAL_STEPS })}</span>
          <span className="font-semibold text-primary">{t(STEP_KEYS[step - 1])}</span>
        </div>
        <div className="h-1.5 rounded-full bg-[#E7F7F7]" aria-hidden="true">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
          />
        </div>
        <ol className="flex flex-wrap gap-1.5" aria-label={t("step_of", { current: step, total: TOTAL_STEPS })}>
          {STEP_KEYS.map((key, index) => {
            const number = index + 1;
            const active = number === step;
            const complete = number < step;
            return (
              <li
                key={key}
                aria-current={active ? "step" : undefined}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ${
                  active
                    ? "bg-primary text-white"
                    : complete
                      ? "bg-primary-soft text-primary"
                      : "bg-[#ECEAEF] text-[#5B3B6B]"
                }`}
              >
                <span aria-hidden="true">{number}</span>
                <span className="hidden sm:inline">{t(key)}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {stepError && (
        <div className="rounded-card border border-[#F2B8B5] bg-emergency-soft p-4 text-sm text-[#7A1F1A]" role="alert">
          {stepError}
        </div>
      )}

      {step === 1 && (
        <div className="card p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-start gap-2 mb-1">
              <span className="field-label mb-0" id="reporting-label">{t("r_reporting_type")}</span>
              <AudioButton textKey="r_reporting_hint" />
            </div>
            <p className="field-hint">{t("r_reporting_hint")}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-labelledby="reporting-label">
              {REPORTING_OPTIONS.map((opt) => {
                const checked = form.reportingType === opt.value;
                return (
                  <label key={opt.value} className={`relative flex min-h-[72px] cursor-pointer items-center gap-3 rounded-card border p-4 ${checked ? "border-primary bg-primary-soft shadow-[inset_0_0_0_1px_#4A0A63]" : "border-border bg-[#FBFAFC]"}`}>
                    <input
                      type="radio"
                      name="reportingType"
                      className="h-[18px] w-[18px]"
                      checked={checked}
                      onChange={() => update("reportingType", opt.value)}
                    />
                    <span className="text-2xl leading-none" aria-hidden="true">{opt.icon}</span>
                    <span className="text-sm font-semibold text-ink">{t(opt.key)}</span>
                  </label>
                );
              })}
            </div>
          </div>
          <StepActions onNext={goNext} nextLabel={t("next")} />
        </div>
      )}

      {step === 2 && (
        <div className="card p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-start gap-2 mb-1">
              <span className="field-label mb-0" id="violence-label">{t("what_happened")}</span>
              <AudioButton textKey="what_happened_hint" />
            </div>
            <p className="field-hint">{t("what_happened_hint")}</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3" role="group" aria-labelledby="violence-label">
              {VIOLENCE_OPTIONS.map((opt) => {
                const checked = form.violenceTypes.includes(opt.value);
                return (
                  <label key={opt.value} className={`relative flex min-h-[96px] cursor-pointer flex-col gap-2 rounded-card border p-4 ${checked ? "border-primary bg-primary-soft shadow-[inset_0_0_0_1px_#4A0A63]" : "border-border bg-[#FBFAFC]"}`}>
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
          <StepActions onBack={goBack} onNext={goNext} backLabel={t("back")} nextLabel={t("next")} />
        </div>
      )}

      {step === 3 && (
        <div className="card p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-start gap-2 mb-1">
              <span className="field-label mb-0">{t("r_incident_title")}</span>
              <AudioButton textKey="r_incident_hint" />
            </div>
            <p className="field-hint">{t("r_incident_hint")}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="incidentDate" className="field-label">{t("r_incident_date")}</label>
                <input id="incidentDate" type="date" className="input" value={form.incidentDate} onChange={(e) => update("incidentDate", e.target.value)} />
              </div>
              <div>
                <label htmlFor="incidentTime" className="field-label">{t("r_incident_time")}</label>
                <input id="incidentTime" type="time" className="input" value={form.incidentTime} onChange={(e) => update("incidentTime", e.target.value)} />
              </div>
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-card border border-border bg-[#FBFAFC] p-4 cursor-pointer">
            <input
              type="checkbox"
              className="mt-1 h-[18px] w-[18px]"
              checked={form.ongoingIncident}
              onChange={(e) => update("ongoingIncident", e.target.checked)}
            />
            <span>
              <span className="block text-sm font-semibold text-ink">{t("r_ongoing")}</span>
              <span className="block text-sm text-[#5B3B6B] mt-1">{t("r_ongoing_hint")}</span>
            </span>
          </label>

          <div>
            <div className="flex items-start gap-2 mb-1">
              <label htmlFor="reportDescription" className="field-label mb-0">{t("tell_more")}</label>
              <AudioButton textKey="tell_more_hint" />
            </div>
            <p className="field-hint">{t("tell_more_hint")}</p>
            <textarea id="reportDescription" className="input min-h-[120px]" value={form.description} onChange={(e) => update("description", e.target.value)} maxLength={4000} placeholder={t("write_here")} />
          </div>

          <StepActions onBack={goBack} onNext={goNext} backLabel={t("back")} nextLabel={t("next")} />
        </div>
      )}

      {step === 4 && (
        <div className="card p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-start gap-2 mb-1">
              <span className="field-label mb-0">{t("r_location_title")}</span>
              <AudioButton textKey="r_location_hint" />
            </div>
            <p className="field-hint">{t("r_location_hint")}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="region" className="field-label">{t("r_region")}</label>
                <input id="region" className="input" value={form.region} onChange={(e) => update("region", e.target.value)} maxLength={100} autoComplete="address-level1" />
              </div>
              <div>
                <label htmlFor="city" className="field-label">{t("r_city")}</label>
                <input id="city" className="input" value={form.city} onChange={(e) => update("city", e.target.value)} maxLength={100} autoComplete="address-level2" />
              </div>
              <div>
                <label htmlFor="zone" className="field-label">{t("r_zone")}</label>
                <input id="zone" className="input" value={form.zone} onChange={(e) => update("zone", e.target.value)} maxLength={100} />
              </div>
              <div>
                <label htmlFor="woreda" className="field-label">{t("r_woreda")}</label>
                <input id="woreda" className="input" value={form.woreda} onChange={(e) => update("woreda", e.target.value)} maxLength={100} />
              </div>
              <div>
                <label htmlFor="kebele" className="field-label">{t("r_kebele")}</label>
                <input id="kebele" className="input" value={form.kebele} onChange={(e) => update("kebele", e.target.value)} maxLength={100} />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-start gap-2 mb-1">
              <span className="field-label mb-0">{t("share_gps")}</span>
              <AudioButton textKey="gps_hint" />
            </div>
            <p className="field-hint">{t("gps_hint")}</p>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="btn btn-primary" onClick={getGps}>
                <span aria-hidden="true">📍</span>{t("use_my_location")}
              </button>
              {form.gpsLat != null && form.gpsLng != null ? (
                <span className="text-sm text-[#2F6B4F] font-medium" aria-live="polite">
                  {t("location_added")} ({form.gpsLat.toFixed(4)}, {form.gpsLng.toFixed(4)})
                </span>
              ) : (
                <span className="text-sm text-[#5B3B6B]" aria-live="polite">{gpsStatus}</span>
              )}
            </div>
          </div>

          <div className="rounded-card border border-[#C9DEEC] bg-info-soft p-4 text-sm text-ink">
            <p>{t("privacy_reminder")}</p>
          </div>

          <StepActions onBack={goBack} onNext={goNext} backLabel={t("back")} nextLabel={t("next")} />
        </div>
      )}

      {step === 5 && (
        <div className="card p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-start gap-2 mb-1">
              <span className="field-label mb-0">{t("r_survivor_title")}</span>
              <AudioButton textKey="r_survivor_hint" />
            </div>
            <p className="field-hint">{t("r_survivor_hint")}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="survivorName" className="field-label">{t("r_survivor_name")}</label>
                <input id="survivorName" className="input" value={form.survivorName} onChange={(e) => update("survivorName", e.target.value)} maxLength={120} autoComplete="name" />
              </div>
              <div>
                <label htmlFor="survivorAge" className="field-label">{t("r_survivor_age")}</label>
                <input id="survivorAge" type="number" min={0} max={120} className="input" value={form.survivorAge} onChange={(e) => update("survivorAge", e.target.value)} />
              </div>
              <div>
                <label htmlFor="survivorPhone" className="field-label">{t("r_survivor_phone")}</label>
                <input id="survivorPhone" type="tel" className="input" value={form.survivorPhone} onChange={(e) => update("survivorPhone", e.target.value)} maxLength={40} autoComplete="tel" />
              </div>
              <div>
                <label htmlFor="safeContact" className="field-label">{t("r_safe_contact")}</label>
                <input id="safeContact" className="input" value={form.safeContact} onChange={(e) => update("safeContact", e.target.value)} maxLength={200} />
              </div>
            </div>
            <p className="field-hint mt-2">{t("r_safe_contact_hint")}</p>
          </div>

          <div className="rounded-card border border-[#C9DEEC] bg-info-soft p-4 text-sm text-ink">
            <p>{t("privacy_reminder")}</p>
          </div>

          <StepActions onBack={goBack} onNext={goNext} backLabel={t("back")} nextLabel={t("next")} />
        </div>
      )}

      {step === 6 && (
        <div className="card p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-start gap-2 mb-1">
              <span className="field-label mb-0">{t("r_perpetrator_title")}</span>
              <AudioButton textKey="r_perpetrator_hint" />
            </div>
            <p className="field-hint">{t("r_perpetrator_hint")}</p>
            <div className="space-y-4">
              <div>
                <label htmlFor="perpetratorRelationship" className="field-label">{t("r_perpetrator_relationship")}</label>
                <input id="perpetratorRelationship" className="input" value={form.perpetratorRelationship} onChange={(e) => update("perpetratorRelationship", e.target.value)} maxLength={120} placeholder={t("r_relationship_placeholder")} />
              </div>
              <div>
                <label htmlFor="perpetratorName" className="field-label">{t("r_perpetrator_name")}</label>
                <input id="perpetratorName" className="input" value={form.perpetratorName} onChange={(e) => update("perpetratorName", e.target.value)} maxLength={120} />
              </div>
              <div>
                <label htmlFor="perpetratorDetails" className="field-label">{t("r_perpetrator_details")}</label>
                <textarea id="perpetratorDetails" className="input min-h-[96px]" value={form.perpetratorDetails} onChange={(e) => update("perpetratorDetails", e.target.value)} maxLength={1000} />
              </div>
            </div>
          </div>
          <StepActions onBack={goBack} onNext={goNext} backLabel={t("back")} nextLabel={t("next")} />
        </div>
      )}

      {step === 7 && (
        <div className="card p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-start gap-2 mb-1">
              <span className="field-label mb-0">{t("r_evidence_title")}</span>
              <AudioButton textKey="r_evidence_hint" />
            </div>
            <p className="field-hint">{t("r_evidence_hint")}</p>
            <p className="text-sm text-[#5B3B6B] mb-3">{t("r_evidence_note")}</p>
            <label className="btn btn-secondary cursor-pointer w-fit">
              <span aria-hidden="true">📎</span>
              {t("r_evidence_add")}
              <input
                type="file"
                multiple
                className="sr-only"
                accept=".jpg,.jpeg,.png,.webp,.gif,.heic,.heif,.mp4,.mov,.webm,.pdf,.txt,.doc,.docx,.xls,.xlsx,image/*,video/*"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>

            {evidenceError && (
              <p className="mt-2 text-sm text-emergency" role="alert">{evidenceError}</p>
            )}

            {evidenceFiles.length === 0 ? (
              <p className="mt-3 text-sm text-[#5B3B6B]">{t("r_evidence_empty")}</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {evidenceFiles.map((file, index) => (
                  <li key={`${file.name}-${file.size}-${file.lastModified}-${index}`} className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-[#FBFAFC] p-3">
                    <span className="text-sm text-ink break-all">
                      {file.name} <span className="text-[#5B3B6B]">({formatFileSize(file.size)})</span>
                    </span>
                    <button type="button" className="btn btn-ghost min-h-[36px] py-1 text-sm" onClick={() => removeFile(index)}>
                      {t("r_remove")}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <StepActions onBack={goBack} onNext={goNext} backLabel={t("back")} nextLabel={t("next")} />
        </div>
      )}

      {step === 8 && (
        <div className="card p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-start gap-2 mb-1">
              <span className="field-label mb-0" id="support-label">{t("r_support_title")}</span>
              <AudioButton textKey="r_support_hint" />
            </div>
            <p className="field-hint">{t("r_support_hint")}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="group" aria-labelledby="support-label">
              {SUPPORT_OPTIONS.map((opt) => {
                const checked = form.supportRequired.includes(opt.value);
                return (
                  <label key={opt.value} className={`relative flex min-h-[72px] cursor-pointer items-center gap-3 rounded-card border p-4 ${checked ? "border-primary bg-primary-soft shadow-[inset_0_0_0_1px_#4A0A63]" : "border-border bg-[#FBFAFC]"}`}>
                    <input
                      type="checkbox"
                      className="h-[18px] w-[18px]"
                      checked={checked}
                      onChange={() => toggleSupport(opt.value)}
                    />
                    <span className="text-2xl leading-none" aria-hidden="true">{opt.icon}</span>
                    <span className="text-sm font-semibold text-ink">{t(opt.key)}</span>
                  </label>
                );
              })}
            </div>
          </div>
          <StepActions onBack={goBack} onNext={goNext} backLabel={t("back")} nextLabel={t("next")} />
        </div>
      )}

      {step === 9 && (
        <div className="card p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-start gap-2 mb-1">
              <span className="field-label mb-0">{t("review_title")}</span>
              <AudioButton textKey="r_review_note" />
            </div>
            <p className="field-hint">{t("r_review_note")}</p>
            <div className="rounded-card border border-[#E6E4DF] bg-[#FAFAF8] p-4">
              <ReviewRow label={t("r_field_reporting_type")} value={selectedReportingLabel} />
              <ReviewRow label={t("field_violence_types")} value={selectedViolenceLabels} />
              <ReviewRow label={t("r_field_incident")} value={[form.incidentDate, form.incidentTime].filter(Boolean).join(" · ") || t("r_not_provided")} />
              <ReviewRow label={t("r_field_ongoing")} value={form.ongoingIncident ? t("yes") : t("no")} />
              <ReviewRow label={t("field_description")} value={form.description.trim() || t("r_not_provided")} />
              <ReviewRow label={t("r_field_location_admin")} value={locationValues.join(", ") || t("r_not_provided")} />
              <ReviewRow label={t("field_gps")} value={form.gpsLat != null && form.gpsLng != null ? `${form.gpsLat.toFixed(5)}, ${form.gpsLng.toFixed(5)}` : t("r_not_provided")} />
              <ReviewRow label={t("r_field_survivor")} value={survivorValues.join(" · ") || t("r_not_provided")} />
              <ReviewRow label={t("r_field_perpetrator")} value={perpetratorValues.join(" · ") || t("r_not_provided")} />
              <ReviewRow label={t("r_field_evidence")} value={evidenceFiles.length > 0 ? t("r_files_count", { count: evidenceFiles.length }) : t("r_not_provided")} />
              <ReviewRow label={t("r_field_support")} value={selectedSupportLabels || t("r_not_provided")} />
              <ReviewRow label={t("field_destinations")} value={destinationLabels.join(", ") || t("r_not_provided")} last />
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-card border border-border bg-[#FBFAFC] p-4 cursor-pointer">
            <input
              type="checkbox"
              className="mt-1 h-[18px] w-[18px]"
              checked={form.consent}
              onChange={(e) => {
                update("consent", e.target.checked);
                setStepError("");
              }}
            />
            <span className="text-sm text-ink">{t("r_consent_label")}</span>
          </label>

          <div className="rounded-card border border-[#C9DEEC] bg-info-soft p-4 text-sm text-ink">
            <p>{t("r_report_id_note")}</p>
          </div>

          {error && (
            <div className="rounded-card border border-[#F2B8B5] bg-emergency-soft p-4 text-sm text-[#7A1F1A]" role="alert">
              {error}
            </div>
          )}

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
            <button type="button" className="btn btn-secondary" onClick={goBack}>← {t("back")}</button>
            <button type="button" className="btn btn-primary" onClick={submit} disabled={loading}>
              {loading ? t("sending") : t("submit_report")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StepActions({
  onBack,
  onNext,
  backLabel,
  nextLabel,
}: {
  onBack?: () => void;
  onNext?: () => void;
  backLabel?: string;
  nextLabel?: string;
}) {
  return (
    <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
      {onBack ? (
        <button type="button" className="btn btn-secondary" onClick={onBack}>← {backLabel}</button>
      ) : (
        <span />
      )}
      {onNext ? (
        <button type="button" className="btn btn-primary" onClick={onNext}>{nextLabel} →</button>
      ) : null}
    </div>
  );
}

function ReviewRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <div className={`py-2 grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-1 sm:gap-3 ${last ? "" : "border-b border-[#ECEAE7]"}`}>
      <span className="text-sm text-[#5B3B6B]">{label}</span>
      <span className="text-sm font-medium text-ink whitespace-pre-wrap break-words">{value}</span>
    </div>
  );
}
