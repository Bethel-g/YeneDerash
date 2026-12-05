"use client";

import { useI18n } from "./LanguageProvider";

export function QuickExitButton() {
  const { t } = useI18n();

  const handleExit = () => {
    // Leave quickly. Browser history may remain (user is informed on home).
    try {
      window.location.replace("https://www.google.com/search?q=weather+today");
    } catch {
      window.location.href = "https://www.google.com";
    }
  };

  return (
    <button type="button" onClick={handleExit} className="btn btn-secondary border-[#E8CACA] text-[#7A2E2E]">
      <span aria-hidden="true">↗</span>
      <span>{t("quick_exit")}</span>
    </button>
  );
}
