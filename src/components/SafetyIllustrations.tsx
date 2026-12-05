"use client";

import React from "react";

export type CategoryIllustrationId =
  | "understanding"
  | "types"
  | "protection"
  | "prevention"
  | "reporting"
  | "supporting"
  | "physical"
  | "sexual"
  | "psychological"
  | "economic"
  | "marriage"
  | "digital";

export function SafetyIllustration({
  id,
  className = "w-10 h-10",
}: {
  id: CategoryIllustrationId;
  className?: string;
}) {
  switch (id) {
    case "understanding":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#F3EEF8" />
          <path
            d="M14 16.5C14 14.567 15.567 13 17.5 13H24V35H17.5C15.567 35 14 33.433 14 31.5V16.5Z"
            stroke="#5B2A86"
            strokeWidth="2.2"
          />
          <path
            d="M34 16.5C34 14.567 32.433 13 30.5 13H24V35H30.5C32.433 35 34 33.433 34 31.5V16.5Z"
            stroke="#5B2A86"
            strokeWidth="2.2"
          />
          <path d="M18 19H21M18 24H21M27 19H30M27 24H30" stroke="#5B2A86" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "types":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#FFFAEB" />
          <path
            d="M24 12L36 33H12L24 12Z"
            stroke="#93370D"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M24 20V26" stroke="#93370D" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="24" cy="29.5" r="1.4" fill="#93370D" />
        </svg>
      );
    case "protection":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#ECFDF3" />
          <path
            d="M24 12L34 16V24C34 30.2 29.7 35.1 24 37C18.3 35.1 14 30.2 14 24V16L24 12Z"
            stroke="#067647"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M20 24.5L22.8 27.3L28.5 21.5" stroke="#067647" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "prevention":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#EFF8FF" />
          <circle cx="18" cy="19" r="3.5" stroke="#175CD3" strokeWidth="2.2" />
          <circle cx="30" cy="19" r="3.5" stroke="#175CD3" strokeWidth="2.2" />
          <path d="M12.5 32C12.5 28.7 15 26 18 26C21 26 23.5 28.7 23.5 32" stroke="#175CD3" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M24.5 32C24.5 28.7 27 26 30 26C33 26 35.5 28.7 35.5 32" stroke="#175CD3" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "reporting":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#FDECEA" />
          <path
            d="M17 13H27L33 19V34C33 35.1 32.1 36 31 36H17C15.9 36 15 35.1 15 34V15C15 13.9 15.9 13 17 13Z"
            stroke="#B42318"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M27 13V19H33" stroke="#B42318" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M20 24H28M20 29H25" stroke="#B42318" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "supporting":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#F3EEF8" />
          <path
            d="M24 34C24 34 14 27.6 14 20.5C14 17.4 16.4 15 19.4 15C21.3 15 23 16 24 17.5C25 16 26.7 15 28.6 15C31.6 15 34 17.4 34 20.5C34 27.6 24 34 24 34Z"
            stroke="#5B2A86"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "physical":
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="10" fill="#FDECEA" />
          <path d="M20 11V21M20 26.5V27.5" stroke="#B42318" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="20" cy="20" r="11" stroke="#B42318" strokeWidth="2" />
        </svg>
      );
    case "sexual":
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="10" fill="#F3EEF8" />
          <path d="M20 10L29 14V21C29 26.2 25.2 30.2 20 31.8C14.8 30.2 11 26.2 11 21V14L20 10Z" stroke="#5B2A86" strokeWidth="2" />
          <path d="M16.5 17.5L23.5 24.5M23.5 17.5L16.5 24.5" stroke="#5B2A86" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "psychological":
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="10" fill="#FFFAEB" />
          <path d="M12 16C12 13.8 13.8 12 16 12H24C26.2 12 28 13.8 28 16V22C28 24.2 26.2 26 24 26H19L14 30V26H16C13.8 26 12 24.2 12 22V16Z" stroke="#93370D" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case "economic":
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="10" fill="#ECFDF3" />
          <rect x="10" y="14" width="20" height="13" rx="2.5" stroke="#067647" strokeWidth="2" />
          <circle cx="20" cy="20.5" r="2.5" stroke="#067647" strokeWidth="2" />
        </svg>
      );
    case "marriage":
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="10" fill="#EFF8FF" />
          <circle cx="17" cy="21" r="5.5" stroke="#175CD3" strokeWidth="2" />
          <circle cx="23.5" cy="21" r="5.5" stroke="#175CD3" strokeWidth="2" />
        </svg>
      );
    case "digital":
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="10" fill="#F3EEF8" />
          <rect x="14" y="10" width="12" height="20" rx="2.5" stroke="#5B2A86" strokeWidth="2" />
          <circle cx="20" cy="26.5" r="1.2" fill="#5B2A86" />
        </svg>
      );
  }
}

export function HeroSafetyBannerIllustration() {
  return (
    <svg viewBox="0 0 220 120" fill="none" className="w-full max-w-[220px] h-auto" aria-hidden="true">
      <rect x="8" y="8" width="204" height="104" rx="16" fill="#F3EEF8" />
      <path
        d="M110 24L142 36V58C142 77 128.5 92 110 98C91.5 92 78 77 78 58V36L110 24Z"
        fill="#FFFFFF"
        stroke="#5B2A86"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M98 60L106 68L124 50" stroke="#067647" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="44" cy="46" r="10" fill="#FFFFFF" stroke="#D8D2DE" strokeWidth="2" />
      <circle cx="176" cy="46" r="10" fill="#FFFFFF" stroke="#D8D2DE" strokeWidth="2" />
      <circle cx="44" cy="80" r="7" fill="#ECFDF3" stroke="#067647" strokeWidth="1.5" />
      <circle cx="176" cy="80" r="7" fill="#FFFAEB" stroke="#93370D" strokeWidth="1.5" />
    </svg>
  );
}
