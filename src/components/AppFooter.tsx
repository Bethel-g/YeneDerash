"use client";

import { useI18n } from "./LanguageProvider";

export function AppFooter() {
  const { t } = useI18n();
  return (
    <footer className="mx-auto max-w-[1120px] px-4 sm:px-6 pb-10 text-sm text-[#5F5968]">
      <p><span className="font-semibold text-ink">SafeHer Ethiopia</span> — {t("footer_proto")}</p>
      <p className="mt-1">{t("footer_help")}</p>
    </footer>
  );
}
