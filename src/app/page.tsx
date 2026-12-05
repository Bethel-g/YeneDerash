"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useI18n } from "@/components/LanguageProvider";
import { AudioButton } from "@/components/AudioButton";

type HomeCardProps = {
  href: string;
  title: string;
  description: string;
  action: string;
  icon: ReactNode;
  emergency?: boolean;
  readAloudLabel: string;
};

function HomeCard({ href, title, description, action, icon, emergency = false, readAloudLabel }: HomeCardProps) {
  const spokenText = `${title}. ${description} ${action}.`;
  const theme = emergency
    ? "border-emergency bg-emergency text-white hover:bg-emergency-dark"
    : "border-[#E5DDED] bg-white text-ink hover:border-primary hover:bg-[#FCFAFD]";

  return (
    <article className={`relative isolate flex flex-col overflow-hidden rounded-xl border-2 p-5 shadow-sm transition-colors sm:p-6 ${emergency ? "min-h-[230px] lg:col-span-3" : "min-h-[270px]"} ${theme}`}>
      <Link
        href={href}
        aria-label={`${title}. ${description} ${action}.`}
        className={`absolute inset-0 z-10 rounded-xl focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 ${emergency ? "focus-visible:outline-white" : "focus-visible:outline-[#4A0A63]"}`}
      >
        <span className="sr-only">{title}. {description} {action}.</span>
      </Link>

      <div aria-hidden="true" className="flex h-full flex-1 flex-col pr-14">
        <div className={`mb-4 flex items-center justify-center ${emergency ? "h-14 w-14 text-white" : "h-12 w-12 text-primary"}`}>
          {icon}
        </div>
        <h2 className={`text-2xl font-bold leading-tight ${emergency ? "text-white sm:text-3xl" : "text-primary"}`}>{title}</h2>
        <p className={`mb-5 mt-2 text-base leading-relaxed ${emergency ? "text-white" : "text-[#40364A]"}`}>{description}</p>
        <span className={`mt-auto inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-md px-5 py-3 text-base font-bold ${emergency ? "bg-white text-emergency" : "bg-primary text-white"}`}>
          {action}
          <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 10h12M10 4l6 6-6 6" />
          </svg>
        </span>
      </div>

      <div className="absolute right-4 top-4 z-20">
        <AudioButton label={spokenText} ariaLabel={readAloudLabel} />
      </div>
    </article>
  );
}

function AlertIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-12 w-12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M24 5 44 41H4L24 5Z" />
      <path d="M24 18v10" />
      <path d="M24 35h.02" />
    </svg>
  );
}

function MessageIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-12 w-12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 9h32v24H22L11 41v-8H8V9Z" />
      <path d="M16 18h16M16 25h11" />
    </svg>
  );
}

function MapPinIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-12 w-12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M39 20c0 11-15 24-15 24S9 31 9 20a15 15 0 1 1 30 0Z" />
      <circle cx="24" cy="20" r="5" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-12 w-12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="21" cy="21" r="13" />
      <path d="m31 31 11 11" />
    </svg>
  );
}

export default function HomePage() {
  const { t } = useI18n();

  return (
    <div className="mx-auto max-w-[960px] space-y-6">
      <section aria-label={t("home_eyebrow")} className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <HomeCard
          href="/emergency"
          title={t("emergency_help")}
          description={t("emergency_help_desc")}
          action={t("emergency_cta")}
          icon={<AlertIcon />}
          emergency
          readAloudLabel={t("read_card_aloud")}
        />
        <HomeCard
          href="/report"
          title={t("report_violence")}
          description={t("report_violence_desc")}
          action={t("report_cta")}
          icon={<MessageIcon />}
          readAloudLabel={t("read_card_aloud")}
        />
        <HomeCard
          href="/support"
          title={t("get_support")}
          description={t("get_support_desc")}
          action={t("support_cta")}
          icon={<MapPinIcon />}
          readAloudLabel={t("read_card_aloud")}
        />
        <HomeCard
          href="/track"
          title={t("track_report")}
          description={t("track_report_desc")}
          action={t("track_cta")}
          icon={<SearchIcon />}
          readAloudLabel={t("read_card_aloud")}
        />
      </section>

    </div>
  );
}
