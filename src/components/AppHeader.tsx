"use client";

import Image from "next/image";
import Link from "next/link";
import { LANGUAGES, type Lang } from "@/lib/i18n";
import { useI18n } from "./LanguageProvider";
import { QuickExitButton } from "./QuickExitButton";

export function AppHeader() {
  const { lang, setLang, t } = useI18n();

  return (
    <>
      <header className="mx-auto max-w-[960px] px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-[#EFEAEF]">
        <Link href="/" className="flex items-center gap-3 no-underline" aria-label={t("app_name")}>
          <Image
            src="/logo.png"
            alt=""
            width={44}
            height={44}
            className="h-11 w-11 rounded-full object-contain"
            priority
          />
          <span className="flex items-baseline gap-1">
            <span className="text-xl font-bold text-ink">Yene</span>
            <span className="text-xl font-bold text-primary">Derash</span>
          </span>
        </Link>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Link href="/staff/login" className="btn btn-secondary no-underline py-2 min-h-[44px]">
            {t("staff_sign_in")}
          </Link>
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
