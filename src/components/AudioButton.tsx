"use client";

import { useState } from "react";
import { useI18n } from "./LanguageProvider";

export function AudioButton({ textKey, label }: { textKey?: string; label?: string }) {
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
      className="inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-control border border-border bg-white text-ink hover:bg-[#F7F4FA]"
      aria-label={speaking ? t("stop_audio") : t("play_audio")}
      aria-pressed={speaking}
      onClick={onClick}
      title={speaking ? t("stop_audio") : t("play_audio")}
    >
      <span aria-hidden="true">{speaking ? "■" : "🔊"}</span>
    </button>
  );
}
