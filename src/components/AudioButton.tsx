"use client";

import { useState } from "react";
import { useI18n } from "./LanguageProvider";

export function AudioButton({ textKey, label, ariaLabel }: { textKey?: string; label?: string; ariaLabel?: string }) {
  const { t, lang } = useI18n();
  const [speaking, setSpeaking] = useState(false);
  const text = label ?? (textKey ? t(textKey) : "");

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!text) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    // Best-effort language mapping; browser voices vary.
    const langMap: Record<string, string> = { en: "en-US", am: "am-ET", om: "om-ET", ti: "ti-ET" };
    utter.lang = langMap[lang] || "en-US";
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(utter);
  };

  return (
    <button
      type="button"
      className="inline-flex items-center justify-center w-12 h-12 min-w-[48px] min-h-[48px] rounded-control border border-border bg-white text-ink hover:bg-[#EAFEFE]"
      aria-label={speaking ? t("stop_audio") : ariaLabel ?? t("play_audio")}
      aria-pressed={speaking}
      onClick={onClick}
      title={speaking ? t("stop_audio") : ariaLabel ?? t("play_audio")}
    >
      {speaking ? (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
          <rect x="6" y="6" width="12" height="12" rx="1" />
        </svg>
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 5 6 9H3v6h3l5 4V5Z" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M19 5a10 10 0 0 1 0 14" />
        </svg>
      )}
    </button>
  );
}
