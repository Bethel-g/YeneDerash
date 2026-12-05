"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/LanguageProvider";
import {
  HeroSafetyBannerIllustration,
  SafetyIllustration,
} from "@/components/SafetyIllustrations";
import {
  LEARNING_CATEGORIES,
  SAFETY_NOTE_UI,
  type BilingualText,
  type EduLang,
  type LearningCategory,
} from "@/lib/safety-education";

type CmsResource = {
  id: string;
  category: string;
  resourceType: "ARTICLE" | "VIDEO" | "EXTERNAL_LINK" | "ILLUSTRATION";
  status: string;
  titleEn: string;
  titleAm: string;
  summaryEn: string;
  summaryAm: string;
  contentEn: string;
  contentAm: string;
  imageUrl: string;
  videoUrl: string;
  externalUrl: string;
  isMedicalOrLegalDisclaimer: boolean;
  publishedAt: string | null;
};

const PROGRESS_KEY = "yenederash_edu_progress_v1";
const SAVED_KEY = "yenederash_edu_saved_v1";

function pick(text: BilingualText, lang: EduLang): string {
  return lang === "am" && text.am.trim() ? text.am : text.en;
}

export default function SafetyNotePage() {
  const { lang: appLang, setLang } = useI18n();
  const eduLang: EduLang = appLang === "am" ? "am" : "en";

  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [exploredSlugs, setExploredSlugs] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [cmsItems, setCmsItems] = useState<CmsResource[]>([]);
  const [cmsLoading, setCmsLoading] = useState(true);

  useEffect(() => {
    try {
      const p = localStorage.getItem(PROGRESS_KEY);
      if (p) setExploredSlugs(JSON.parse(p));
      const s = localStorage.getItem(SAVED_KEY);
      if (s) setSavedIds(JSON.parse(s));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/education", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (active && data.ok && Array.isArray(data.items)) {
          setCmsItems(data.items);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCmsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const markExplored = (slug: string) => {
    setExploredSlugs((prev) => {
      if (prev.includes(slug)) return prev;
      const next = [...prev, slug];
      try {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleSaved = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openCategory = (cat: LearningCategory) => {
    setSelectedSlug(cat.slug);
    markExplored(cat.slug);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const selectedCategory = useMemo(
    () => LEARNING_CATEGORIES.find((c) => c.slug === selectedSlug) ?? null,
    [selectedSlug]
  );

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return LEARNING_CATEGORIES.filter((cat) => {
      if (showSavedOnly && !savedIds.includes(cat.slug)) return false;
      if (!q) return true;
      const haystack = [
        cat.title.en,
        cat.title.am,
        cat.pageTitle.en,
        cat.pageTitle.am,
        cat.shortDesc.en,
        cat.shortDesc.am,
        cat.intro.en,
        cat.intro.am,
        ...cat.sections.flatMap((s) => [
          s.title.en,
          s.title.am,
          ...s.paragraphs.flatMap((p) => [p.en, p.am]),
          ...(s.bullets?.flatMap((b) => [b.en, b.am]) ?? []),
        ]),
        ...(cat.violenceTypes?.flatMap((v) => [
          v.title.en,
          v.title.am,
          v.summary.en,
          v.summary.am,
          v.explanation.en,
          v.explanation.am,
        ]) ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [searchQuery, showSavedOnly, savedIds]);

  const filteredCmsItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cmsItems.filter((item) => {
      if (selectedCategory && item.category !== selectedCategory.id && !(selectedCategory.id === "SUPPORTING_SURVIVORS" && item.category === "ETHIOPIA_RESOURCES")) {
        return false;
      }
      if (showSavedOnly && !savedIds.includes(item.id)) return false;
      if (!q) return true;
      return [item.titleEn, item.titleAm, item.summaryEn, item.summaryAm, item.contentEn, item.contentAm]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [cmsItems, selectedCategory, searchQuery, showSavedOnly, savedIds]);

  const progressPercent = Math.round((exploredSlugs.length / LEARNING_CATEGORIES.length) * 100);

  return (
    <div className="max-w-[920px] mx-auto space-y-6 pb-10">
      {/* Top Bar: Language Toggle + Quick Action Links */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2">
          {selectedCategory ? (
            <button
              type="button"
              onClick={() => setSelectedSlug(null)}
              className="btn btn-secondary py-2 px-3 min-h-[42px] text-sm"
            >
              ← {pick(SAFETY_NOTE_UI.backToAll, eduLang)}
            </button>
          ) : (
            <Link href="/" className="btn btn-secondary no-underline py-2 px-3 min-h-[42px] text-sm">
              ← {eduLang === "am" ? "ወደ መነሻ" : "Home"}
            </Link>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-md border border-[#D8D2DE] bg-white p-0.5"
            role="group"
            aria-label={eduLang === "am" ? "ቋንቋ ይምረጡ" : "Select language"}
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`px-3 py-1.5 text-sm font-medium rounded ${
                eduLang === "en" ? "bg-primary text-white" : "text-ink hover:bg-[#FAF8FC]"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLang("am")}
              className={`px-3 py-1.5 text-sm font-medium rounded ${
                eduLang === "am" ? "bg-primary text-white" : "text-ink hover:bg-[#FAF8FC]"
              }`}
            >
              አማርኛ
            </button>
          </div>
          <Link href="/support" className="btn btn-primary no-underline py-2 px-4 min-h-[42px] text-sm">
            {pick(SAFETY_NOTE_UI.getSupportCta, eduLang)}
          </Link>
        </div>
      </div>

      {/* Hero Header (Main Dashboard) */}
      {!selectedCategory && (
        <section className="card p-6 sm:p-8 bg-gradient-to-br from-[#FAF8FC] to-white border-[#E5E1EA]">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-3 flex-1">
              <span className="inline-block text-xs font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full bg-primary-soft text-primary">
                {eduLang === "am" ? "የደህንነት ማስታወሻ እና የትምህርት ማዕከል" : "SafeHer Safety Note & Education Center"}
              </span>
              <h1 className="text-2xl sm:text-4xl font-bold text-ink leading-tight">
                {pick(SAFETY_NOTE_UI.heroTitle, eduLang)}
              </h1>
              <p className="text-base text-[#5F5968] max-w-2xl">
                {pick(SAFETY_NOTE_UI.heroSubtitle, eduLang)}
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <Link href="/support" className="btn btn-primary no-underline py-2.5 min-h-[44px] text-sm">
                  {pick(SAFETY_NOTE_UI.getSupportCta, eduLang)}
                </Link>
                <Link href="/report" className="btn btn-secondary no-underline py-2.5 min-h-[44px] text-sm">
                  {pick(SAFETY_NOTE_UI.reportCta, eduLang)}
                </Link>
                <Link href="/emergency" className="btn btn-emergency no-underline py-2.5 min-h-[44px] text-sm">
                  {pick(SAFETY_NOTE_UI.emergencyCta, eduLang)}
                </Link>
              </div>
            </div>
            <div className="hidden sm:block shrink-0">
              <HeroSafetyBannerIllustration />
            </div>
          </div>
        </section>
      )}

      {/* Safety & Privacy Notice */}
      <div
        className="border border-[#EAE5D3] bg-[#FFFDF7] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        role="note"
      >
        <div>
          <p className="font-semibold text-ink text-sm">{pick(SAFETY_NOTE_UI.disclaimerTitle, eduLang)}</p>
          <p className="text-sm text-[#5F5968] mt-0.5">{pick(SAFETY_NOTE_UI.disclaimerBody, eduLang)}</p>
        </div>
        <Link href="/support" className="text-sm font-semibold text-primary whitespace-nowrap hover:underline">
          {pick(SAFETY_NOTE_UI.getSupportCta, eduLang)} →
        </Link>
      </div>

      {/* Progress & Search Bar (Dashboard) */}
      {!selectedCategory && (
        <section className="card p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1">
              <div className="flex items-center justify-between text-sm mb-1.5">
                <span className="font-semibold text-ink">{pick(SAFETY_NOTE_UI.progressLabel, eduLang)}</span>
                <span className="text-[#5F5968]">
                  {exploredSlugs.length} / {LEARNING_CATEGORIES.length}{" "}
                  {eduLang === "am" ? "ምድቦች ተዳሰዋል" : "categories explored"} ({progressPercent}%)
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#EFEAEF] rounded-full overflow-hidden">
                <div
                  className="h-full bg-success transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowSavedOnly((v) => !v)}
              className={`btn py-2 px-3 min-h-[42px] text-sm ${
                showSavedOnly ? "btn-primary" : "btn-secondary"
              }`}
            >
              {pick(SAFETY_NOTE_UI.savedFilterLabel, eduLang)} ({savedIds.length})
            </button>
          </div>

          <div>
            <label htmlFor="edu-search" className="sr-only">
              {pick(SAFETY_NOTE_UI.searchPlaceholder, eduLang)}
            </label>
            <input
              id="edu-search"
              type="search"
              className="input min-h-[44px] py-2"
              placeholder={pick(SAFETY_NOTE_UI.searchPlaceholder, eduLang)}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </section>
      )}

      {/* Main 6 Learning Categories Grid */}
      {!selectedCategory && (
        <section aria-label={eduLang === "am" ? "የትምህርት ምድቦች" : "Learning categories"} className="space-y-4">
          {filteredCategories.length === 0 ? (
            <div className="card p-6 text-center text-[#5F5968]">
              {eduLang === "am"
                ? "ከፍለጋዎ ወይም ከተቀመጡት ጋር የሚዛመድ ርዕስ አልተገኘም።"
                : "No educational categories match your search or filter."}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredCategories.map((cat) => {
                const isExplored = exploredSlugs.includes(cat.slug);
                const isSaved = savedIds.includes(cat.slug);
                return (
                  <article key={cat.id} className="card p-5 flex flex-col justify-between gap-4 hover:bg-[#FCFAFC]">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <SafetyIllustration id={cat.icon} className="w-12 h-12 shrink-0" />
                        <div className="flex items-center gap-2">
                          {isExplored && (
                            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-success-soft text-success">
                              ✓ {pick(SAFETY_NOTE_UI.explored, eduLang)}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleSaved(cat.slug)}
                            className={`text-xs font-medium px-2.5 py-1 rounded border ${
                              isSaved
                                ? "bg-primary-soft text-primary border-primary/30"
                                : "bg-white text-[#5F5968] border-[#D8D2DE] hover:bg-[#FAF8FC]"
                            }`}
                          >
                            {isSaved ? `★ ${pick(SAFETY_NOTE_UI.saved, eduLang)}` : `☆ ${pick(SAFETY_NOTE_UI.saveForLater, eduLang)}`}
                          </button>
                        </div>
                      </div>

                      <div>
                        <h2 className="text-lg font-bold text-ink">{pick(cat.title, eduLang)}</h2>
                        <p className="text-sm text-[#5F5968] mt-1.5">{pick(cat.shortDesc, eduLang)}</p>
                      </div>
                    </div>

                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => openCategory(cat)}
                        className="btn btn-primary py-2 px-4 min-h-[42px] text-sm w-full sm:w-auto"
                      >
                        {pick(SAFETY_NOTE_UI.readMore, eduLang)} →
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Detailed Category View */}
      {selectedCategory && (
        <article className="space-y-6">
          <div className="card p-6 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <SafetyIllustration id={selectedCategory.icon} className="w-14 h-14 shrink-0" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                    {pick(selectedCategory.title, eduLang)}
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-bold text-ink mt-1">
                    {pick(selectedCategory.pageTitle, eduLang)}
                  </h1>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleSaved(selectedCategory.slug)}
                  className="btn btn-secondary py-2 px-3 min-h-[40px] text-sm"
                >
                  {savedIds.includes(selectedCategory.slug)
                    ? `★ ${pick(SAFETY_NOTE_UI.saved, eduLang)}`
                    : `☆ ${pick(SAFETY_NOTE_UI.saveForLater, eduLang)}`}
                </button>
                <span className="text-xs font-medium px-2.5 py-1.5 rounded-full bg-success-soft text-success">
                  ✓ {pick(SAFETY_NOTE_UI.explored, eduLang)}
                </span>
              </div>
            </div>

            <p className="text-base text-ink leading-relaxed">{pick(selectedCategory.intro, eduLang)}</p>
          </div>

          {/* Expandable Sections */}
          {selectedCategory.sections.map((section, idx) => {
            const isOpen = expandedIds[section.id] ?? idx === 0;
            return (
              <section key={section.id} className="card overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleExpand(section.id)}
                  aria-expanded={isOpen}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left bg-white hover:bg-[#FAF8FC]"
                >
                  <h2 className="text-lg font-bold text-ink">{pick(section.title, eduLang)}</h2>
                  <span className="text-primary font-bold text-lg shrink-0">{isOpen ? "−" : "+"}</span>
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 space-y-3 border-t border-[#EFEAEF]">
                    {section.paragraphs.map((p, i) => (
                      <p key={i} className="text-base text-[#36313D] leading-relaxed">
                        {pick(p, eduLang)}
                      </p>
                    ))}
                    {section.bullets && section.bullets.length > 0 && (
                      <ul className="list-disc pl-5 space-y-1.5 text-base text-[#36313D]">
                        {section.bullets.map((b, i) => (
                          <li key={i}>{pick(b, eduLang)}</li>
                        ))}
                      </ul>
                    )}
                    {section.note && (
                      <div className="rounded-md border border-[#EAE5D3] bg-[#FFFDF7] p-3.5 text-sm text-ink">
                        {pick(section.note, eduLang)}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}

          {/* Myths and Facts */}
          {selectedCategory.mythsAndFacts && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-ink">
                {eduLang === "am" ? "የተሳሳቱ አመለካከቶች እና እውነታዎች" : "Common Myths and Facts"}
              </h2>
              <div className="grid grid-cols-1 gap-3">
                {selectedCategory.mythsAndFacts.map((mf) => (
                  <div key={mf.id} className="card p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-md bg-emergency-soft/60 p-3 text-sm text-ink">
                      <p className="font-semibold text-emergency">{pick(mf.myth, eduLang)}</p>
                    </div>
                    <div className="rounded-md bg-success-soft p-3 text-sm text-ink">
                      <p className="font-semibold text-success">{pick(mf.fact, eduLang)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 6 Types of Violence Cards */}
          {selectedCategory.violenceTypes && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {selectedCategory.violenceTypes.map((vt) => {
                const isOpen = !!expandedIds[`vt-${vt.id}`];
                return (
                  <div key={vt.id} className="card p-5 space-y-3 flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-3">
                        <SafetyIllustration id={vt.icon} className="w-10 h-10 shrink-0" />
                        <div>
                          <span className="text-xs font-bold text-primary">
                            {eduLang === "am" ? "ዓይነት" : "Type"} {vt.letter}
                          </span>
                          <h3 className="text-lg font-bold text-ink">{pick(vt.title, eduLang)}</h3>
                        </div>
                      </div>
                      <p className="text-sm text-[#5F5968]">{pick(vt.summary, eduLang)}</p>
                      <p className="text-sm text-ink">{pick(vt.explanation, eduLang)}</p>

                      {isOpen && (
                        <div className="space-y-3 pt-2 border-t border-[#EFEAEF] text-sm">
                          <div>
                            <p className="font-semibold text-ink">
                              {eduLang === "am" ? "ተጨባጭ ምሳሌዎች፡" : "Realistic Examples:"}
                            </p>
                            <ul className="list-disc pl-5 text-[#36313D] space-y-1 mt-1">
                              {vt.examples.map((ex, i) => (
                                <li key={i}>{pick(ex, eduLang)}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="font-semibold text-ink">
                              {eduLang === "am" ? "የማስጠንቀቂያ ምልክቶች፡" : "Common Warning Signs:"}
                            </p>
                            <ul className="list-disc pl-5 text-[#36313D] space-y-1 mt-1">
                              {vt.warningSigns.map((ws, i) => (
                                <li key={i}>{pick(ws, eduLang)}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="font-semibold text-ink">
                              {eduLang === "am" ? "ሊያስከትል የሚችለው ጉዳት፡" : "Possible Consequences:"}
                            </p>
                            <ul className="list-disc pl-5 text-[#36313D] space-y-1 mt-1">
                              {vt.consequences.map((c, i) => (
                                <li key={i}>{pick(c, eduLang)}</li>
                              ))}
                            </ul>
                          </div>
                          <div className="rounded-md bg-primary-soft p-3 text-ink">
                            <p className="font-semibold text-primary">
                              {eduLang === "am" ? "እርዳታ እንዴት ማግኘት ይቻላል፡" : "Where & How to Seek Assistance:"}
                            </p>
                            <p className="mt-1">{pick(vt.seekingHelp, eduLang)}</p>
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleExpand(`vt-${vt.id}`)}
                      className="btn btn-secondary py-2 px-3 min-h-[40px] text-sm w-full"
                    >
                      {isOpen
                        ? eduLang === "am"
                          ? "ዝርዝሩን ደብቅ"
                          : "Show Less"
                        : eduLang === "am"
                          ? "ምሳሌዎችን እና የማስጠንቀቂያ ምልክቶችን ይመልከቱ"
                          : "View Examples, Warning Signs & Help"}
                    </button>
                  </div>
                );
              })}
            </section>
          )}

          {/* Things You Should Never Say */}
          {selectedCategory.neverSayItems && (
            <section className="card p-5 space-y-3 border-emergency/20">
              <h2 className="text-xl font-bold text-ink">
                {eduLang === "am" ? "ለተጎጂ በፍጹም መባል የሌለባቸው ነገሮች" : "Things You Should Never Say to a Survivor"}
              </h2>
              <div className="space-y-2.5">
                {selectedCategory.neverSayItems.map((item) => (
                  <div key={item.id} className="rounded-md border border-[#EFEAEF] p-3.5 bg-[#FCFAFC]">
                    <p className="font-semibold text-emergency">{pick(item.phrase, eduLang)}</p>
                    <p className="text-sm text-[#36313D] mt-1">{pick(item.whyHarmful, eduLang)}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Ethiopian GBV Awareness Resources */}
          {selectedCategory.ethiopiaNote && (
            <section className="card p-5 space-y-3 bg-[#FAF8FC]">
              <h2 className="text-xl font-bold text-ink">{pick(selectedCategory.ethiopiaNote.title, eduLang)}</h2>
              {selectedCategory.ethiopiaNote.paragraphs.map((p, i) => (
                <p key={i} className="text-sm sm:text-base text-[#36313D]">
                  {pick(p, eduLang)}
                </p>
              ))}
              <ul className="list-disc pl-5 text-sm sm:text-base text-[#36313D] space-y-1">
                {selectedCategory.ethiopiaNote.bullets.map((b, i) => (
                  <li key={i}>{pick(b, eduLang)}</li>
                ))}
              </ul>
              <div className="pt-2">
                <Link href="/support" className="btn btn-primary no-underline py-2.5 px-4 min-h-[44px] text-sm">
                  {eduLang === "am" ? "የድጋፍ ማውጫውን ይክፈቱ" : "Open Verified Support Directory"} →
                </Link>
              </div>
            </section>
          )}

          {/* Bottom Support CTA */}
          <div className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-primary-soft/50 border-primary/20">
            <div>
              <p className="font-bold text-ink">
                {eduLang === "am" ? "እርዳታ ይፈልጋሉ ወይም ለሌላ ሰው ይጨነቃሉ?" : "Need assistance or worried about someone?"}
              </p>
              <p className="text-sm text-[#5F5968]">
                {eduLang === "am"
                  ? "ያለ ምዝገባ በቀጥታ የድጋፍ አገልግሎቶችን ማግኘት ወይም ሪፖርት ማድረግ ይችላሉ።"
                  : "You can access support services or report safely without creating an account."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/support" className="btn btn-primary no-underline py-2 px-4 min-h-[42px] text-sm">
                {pick(SAFETY_NOTE_UI.getSupportCta, eduLang)}
              </Link>
              <button
                type="button"
                onClick={() => setSelectedSlug(null)}
                className="btn btn-secondary py-2 px-4 min-h-[42px] text-sm"
              >
                ← {pick(SAFETY_NOTE_UI.backToAll, eduLang)}
              </button>
            </div>
          </div>
        </article>
      )}

      {/* Published Administrator-Managed Resources */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-ink">
            {eduLang === "am" ? "ተጨማሪ የታተሙ ትምህርታዊ መረጃዎች" : "Additional Published Educational Resources"}
          </h2>
          {cmsLoading && (
            <span className="text-xs text-[#5F5968]">
              {eduLang === "am" ? "በመጫን ላይ..." : "Loading..."}
            </span>
          )}
        </div>

        {!cmsLoading && filteredCmsItems.length === 0 ? (
          <div className="card p-4 text-sm text-[#5F5968]">
            {eduLang === "am"
              ? "በዚህ ክፍል ውስጥ ተጨማሪ የታተሙ ጽሑፎች የሉም።"
              : "No additional published articles match the current filter."}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCmsItems.map((item) => {
              const title = eduLang === "am" && item.titleAm ? item.titleAm : item.titleEn;
              const summary = eduLang === "am" && item.summaryAm ? item.summaryAm : item.summaryEn;
              const content = eduLang === "am" && item.contentAm ? item.contentAm : item.contentEn;
              const isOpen = !!expandedIds[`cms-${item.id}`];
              const isSaved = savedIds.includes(item.id);
              return (
                <article key={item.id} className="card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-info-soft text-info">
                      {item.resourceType}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleSaved(item.id)}
                      className="text-xs font-medium px-2 py-0.5 rounded border border-[#D8D2DE] text-[#5F5968]"
                    >
                      {isSaved ? `★ ${pick(SAFETY_NOTE_UI.saved, eduLang)}` : `☆ ${pick(SAFETY_NOTE_UI.saveForLater, eduLang)}`}
                    </button>
                  </div>
                  {item.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageUrl}
                      alt={title}
                      className="w-full h-40 object-cover rounded-md border border-[#EFEAEF]"
                    />
                  )}
                  <h3 className="text-lg font-bold text-ink">{title}</h3>
                  {summary && <p className="text-sm text-[#5F5968]">{summary}</p>}
                  {isOpen && (
                    <div className="space-y-2 pt-2 border-t border-[#EFEAEF] text-sm text-[#36313D]">
                      {content && <p className="whitespace-pre-line">{content}</p>}
                      {item.videoUrl && (
                        <p>
                          <a
                            href={item.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary font-medium underline"
                          >
                            {eduLang === "am" ? "ትምህርታዊ ቪዲዮ ይመልከቱ" : "Watch Educational Video"} ↗
                          </a>
                        </p>
                      )}
                      {item.externalUrl && (
                        <p>
                          <a
                            href={item.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary font-medium underline"
                          >
                            {eduLang === "am" ? "ይፋዊ መረጃ ይክፈቱ" : "Open Official Resource"} ↗
                          </a>
                        </p>
                      )}
                      {item.isMedicalOrLegalDisclaimer && (
                        <p className="text-xs text-[#5F5968] italic">
                          {eduLang === "am"
                            ? "ማሳሰቢያ፡ ይህ ትምህርታዊ መረጃ ብቻ ነው፤ የህክምና ወይም የህግ ምክርን አይተካም።"
                            : "Note: Educational content only; does not replace professional medical or legal advice."}
                        </p>
                      )}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleExpand(`cms-${item.id}`)}
                    className="btn btn-secondary py-2 px-3 min-h-[40px] text-sm"
                  >
                    {isOpen
                      ? eduLang === "am"
                        ? "ዝጋ"
                        : "Show Less"
                      : pick(SAFETY_NOTE_UI.readMore, eduLang)}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
