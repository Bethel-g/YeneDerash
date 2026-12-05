"use client";

import Link from "next/link";
import { useI18n } from "@/components/LanguageProvider";
import { AudioButton } from "@/components/AudioButton";

export default function HomePage() {
  const { t } = useI18n();

  return (
    <div className="space-y-6">
      <section aria-labelledby="home-title" className="space-y-3">
        <p className="text-sm font-bold uppercase tracking-wide text-primary">{t("home_eyebrow")}</p>
        <h1 id="home-title" className="text-[32px] leading-tight font-bold text-ink max-w-[820px]">
          {t("home_title")}
        </h1>
        <p className="text-base text-[#5F5968] max-w-[720px]">{t("home_lead")}</p>
      </section>

      <section aria-label={t("home_eyebrow")} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          href="/emergency"
          className="card relative flex items-start gap-4 p-6 pr-16 border-2 border-[#EFCACA] bg-[#FFFAFA] hover:translate-y-[-1px] no-underline min-h-[140px]"
        >
          <div className="text-3xl leading-none" aria-hidden="true">🆘</div>
          <div>
            <span className="block text-2xl font-bold text-emergency mb-1">{t("emergency_help")}</span>
            <span className="block text-base text-[#5F5968]">{t("emergency_help_desc")}</span>
          </div>
          <div className="absolute top-4 right-4">
            <AudioButton textKey="emergency_help" />
          </div>
        </Link>

        <Link
          href="/report"
          className="card relative flex items-start gap-4 p-6 pr-16 border-2 border-[#CFE3DC] bg-[#FBFEFD] hover:translate-y-[-1px] no-underline min-h-[140px]"
        >
          <div className="text-3xl leading-none" aria-hidden="true">📝</div>
          <div>
            <span className="block text-2xl font-bold text-primary mb-1">{t("report_violence")}</span>
            <span className="block text-base text-[#5F5968]">{t("report_violence_desc")}</span>
          </div>
          <div className="absolute top-4 right-4">
            <AudioButton textKey="report_violence" />
          </div>
        </Link>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <Link href="/track" className="btn btn-secondary no-underline">
          <span aria-hidden="true">🔍</span>
          <span>{t("track_report")}</span>
        </Link>
        <Link href="/staff/login" className="text-sm text-[#5F5968] underline underline-offset-2">
          {t("staff_sign_in")}
        </Link>
      </div>

      <div className="card p-4 sm:p-5 bg-warning-soft border-[#F0D68A] flex items-start gap-3" role="note">
        <div className="text-xl leading-7" aria-hidden="true">⚠️</div>
        <div className="flex-1">
          <p className="font-semibold text-ink">{t("safety_note_title")}</p>
          <p className="text-sm text-[#5F5968] mt-1">{t("quick_exit_note")}</p>
        </div>
        <AudioButton textKey="quick_exit_note" />
      </div>
    </div>
  );
}
