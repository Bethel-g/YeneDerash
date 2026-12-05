"use client";

import { useI18n } from "./LanguageProvider";

export function AppFooter() {
  const { t } = useI18n();
  return (
    <footer className="mx-auto max-w-[960px] px-4 sm:px-6 pb-10 pt-4 border-t border-[#EFEAEF] text-sm text-[#5B3B6B]">
      <p><span className="font-medium text-ink">{t("app_name")}</span> — {t("footer_proto")}</p>
      <p className="mt-1">{t("footer_help")}</p>
    </footer>
  );
}
