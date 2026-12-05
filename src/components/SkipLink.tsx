"use client";

import { useI18n } from "./LanguageProvider";

export function SkipLink() {
  const { t } = useI18n();
  return <a className="skip-link" href="#main">{t("skip_to_main")}</a>;
}
