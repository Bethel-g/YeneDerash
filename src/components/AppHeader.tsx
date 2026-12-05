"use client";

import Link from "next/link";
import { LANGUAGES, type Lang } from "@/lib/i18n";
import { useI18n } from "./LanguageProvider";
import { QuickExitButton } from "./QuickExitButton";

export function AppHeader() {
  const { lang, setLang, t } = useI18n();

  return (
    <>
      <div className="bg-[#3A2F1B] text-[#FFF7E6] px-4 py-2 text-sm">
        <div className="mx-auto max-w-[1120px] flex flex-wrap items-center justify-center gap-2 text-center">
          <span className="inline-flex items-center rounded bg-[#F4C542] px-2 py-0.5 text-xs font-bold tracking-wide text-[#2D2300]">
            {t("prototype")}
          </span>
          <span>{t("prototype_note")}</span>
        </div>
      </div>

      <header className="mx-auto max-w-[1120px] px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 no-underline" aria-label={t("app_name")}>
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-primary text-white font-bold" aria-hidden="true">
            ◎
          </span>
          <span className="text-xl font-bold text-ink">
            SafeHer <span className="text-primary">Ethiopia</span>
          </span>
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm text-[#5F5968]" htmlFor="lang-select">{t("language")}</label>
          <select
            id="lang-select"
            className="input min-w-[150px] w-auto py-2"
            value={lang}
            onChange={(e) => setLang(e.target.value as Lang)}
            aria-label={t("language")}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.native}</option>
            ))}
          </select>
          <QuickExitButton />
        </div>
      </header>
    </>
  );
}
