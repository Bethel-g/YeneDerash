"use client";

import Link from "next/link";
import { useI18n } from "@/components/LanguageProvider";
import { AudioButton } from "@/components/AudioButton";

export default function HomePage() {
  const { t } = useI18n();

  return (
    <div className="max-w-[760px] mx-auto space-y-8">
      <section aria-labelledby="home-title" className="space-y-3 pt-2">
        <h1 id="home-title" className="text-3xl sm:text-[36px] leading-tight font-bold text-ink">
          {t("home_title")}
        </h1>
      </section>

      <section aria-label={t("home_eyebrow")} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link href="/support" className="card block p-6 no-underline hover:bg-[#FCFAFC]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xl font-semibold text-primary">{t("get_support")}</p>
              <p className="mt-2 text-sm text-[#5F5968]">{t("get_support_desc")}</p>
            </div>
            <AudioButton textKey="get_support" />
          </div>
        </Link>

        <Link href="/emergency" className="card block p-6 no-underline hover:bg-[#FCFAFC]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xl font-semibold text-emergency">{t("emergency_help")}</p>
              <p className="mt-2 text-sm text-[#5F5968]">{t("emergency_help_desc")}</p>
            </div>
            <AudioButton textKey="emergency_help" />
          </div>
        </Link>

        <Link href="/report" className="card block p-6 no-underline hover:bg-[#FCFAFC]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xl font-semibold text-primary">{t("report_violence")}</p>
              <p className="mt-2 text-sm text-[#5F5968]">{t("report_violence_desc")}</p>
            </div>
            <AudioButton textKey="report_violence" />
          </div>
        </Link>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Link href="/track" className="btn btn-secondary no-underline">{t("track_report")}</Link>
        <Link href="/staff/login" className="btn btn-secondary no-underline">{t("staff_sign_in")}</Link>
      </div>

      <div className="border border-[#EAE5D3] bg-[#FFFDF7] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center gap-3" role="note">
        <div className="flex-1">
          <p className="font-medium text-ink">{t("safety_note_title")}</p>
          <p className="text-sm text-[#5F5968] mt-1">{t("quick_exit_note")}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link href="/safety-note" className="btn btn-primary no-underline py-2 px-4 min-h-[42px] text-sm">
            {t("safety_note_title")} →
          </Link>
          <AudioButton textKey="quick_exit_note" />
        </div>
      </div>
    </div>
  );
}
