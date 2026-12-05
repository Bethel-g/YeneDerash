"use client";

import Link from "next/link";
import { LANGUAGES, type Lang } from "@/lib/i18n";
import { useI18n } from "./LanguageProvider";
import { QuickExitButton } from "./QuickExitButton";

export function AppHeader() {
  const { lang, setLang, t } = useI18n();

  return (
    <>
      <div className="border-b border-[#EFEAEF] bg-[#FCFAFC] px-4 py-2 text-sm text-[#5F5968]">
        <div className="mx-auto max-w-[960px] flex flex-wrap items-center gap-2">
          <span className="font-semibold text-ink">{t("prototype")}</span>
          <span>{t("prototype_note")}</span>
        </div>
      </div>

      <header className="mx-auto max-w-[960px] px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-[#EFEAEF]">
        <Link href="/" className="flex items-center gap-2 no-underline" aria-label={t("app_name")}>
          <span className="text-xl font-bold text-ink">Yene</span>
          <span className="text-xl font-bold text-primary">Derash</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <select
            id="lang-select"
            className="input min-w-[140px] w-auto py-2"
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
