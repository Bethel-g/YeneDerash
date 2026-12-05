"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/LanguageProvider";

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
      </div>
    </div>
  );
}
