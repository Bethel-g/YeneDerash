"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/components/LanguageProvider";

type Facility = {
  id: string;
  name: string;
  nameAm: string;
  nameOm: string;
  nameTi: string;
  category: "POLICE" | "ONE_STOP_CENTER" | "HOSPITAL" | "LEGAL" | "MEDICAL" | "OTHER";
  description: string;
  region: string;
  city: string;
  area: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  phone: string;
  phoneCallable: boolean;
  operatingHours: string;
  verificationStatus: "PENDING_VERIFICATION" | "VERIFIED" | "REJECTED" | "NEEDS_UPDATING";
  verificationSource: string;
  isDemo: boolean;
  services: unknown;
  distanceKm: number | null;
};

type Contact = {
  id: string;
  name: string;
  category: string;
  description: string;
  number: string;
  contactType: "PHONE" | "USSD" | "OTHER";
  isCallable: boolean;
  verificationStatus: "PENDING_VERIFICATION" | "VERIFIED" | "REJECTED" | "NEEDS_UPDATING";
  isDemo: boolean;
};

const verificationLabels: Record<Facility["verificationStatus"], string> = {
  PENDING_VERIFICATION: "Pending verification",
  VERIFIED: "Verified",
  REJECTED: "Rejected",
  NEEDS_UPDATING: "Needs updating",
};

function verificationClass(status: Facility["verificationStatus"]) {
  if (status === "VERIFIED") return "bg-success-soft text-success";
  if (status === "NEEDS_UPDATING") return "bg-warning-soft text-warning";
  if (status === "REJECTED") return "bg-emergency-soft text-emergency";
  return "bg-[#F2F4F7] text-[#344054]";
}

export default function SupportPage() {
  const { t } = useI18n();
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [area, setArea] = useState("");
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationState, setLocationState] = useState<"idle" | "loading" | "granted" | "denied">("idle");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (city.trim()) params.set("city", city.trim());
    if (region.trim()) params.set("region", region.trim());
    if (area.trim()) params.set("area", area.trim());
    if (location) {
      params.set("lat", String(location.lat));
      params.set("lng", String(location.lng));
    }
    try {
      const res = await fetch(`/api/support/directory?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.message || "Could not load support services.");
      setFacilities(data.facilities || []);
      setContacts(data.contacts || []);
    } catch {
      setError("Could not load the support directory. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [area, city, location, region]);

  useEffect(() => { void load(); }, [load]);

  const useLocation = () => {
    if (!navigator.geolocation) {
      setLocationState("denied");
      setError("Location is not available in this browser. Search by city or region instead.");
      return;
    }
    setLocationState("loading");
    setError("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
        setLocationState("granted");
      },
      () => {
        setLocationState("denied");
        setError("Location permission was denied or unavailable. You can still search manually.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  const copyNumber = async (contact: Contact) => {
    try {
      await navigator.clipboard.writeText(contact.number);
      setCopied(contact.id);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setError("Could not copy the number. You can select and copy it manually.");
    }
  };

  const police = facilities.filter((item) => item.category === "POLICE");
  const centers = facilities.filter((item) => item.category !== "POLICE");

  const directionsUrl = (item: Facility) =>
    item.latitude !== null && item.longitude !== null
      ? `https://www.openstreetmap.org/directions?from=&to=${item.latitude}%2C${item.longitude}`
      : `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${item.name} ${item.address} ${item.city}`)}`;

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <p className="text-sm font-bold uppercase tracking-wide text-primary">{t("get_support")}</p>
        <h1 className="text-3xl sm:text-[36px] leading-tight font-bold text-ink">{t("get_support")}</h1>
        <p className="max-w-2xl text-[#5F5968]">{t("get_support_lead")}</p>
        <div className="rounded-card border border-success/20 bg-success-soft p-4 text-sm" role="note">
          <strong>{t("privacy")}: </strong>{t("support_privacy")}
        </div>
      </header>

      <section className="card p-5 space-y-4" aria-labelledby="location-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="location-heading" className="text-lg font-semibold text-ink">{t("search_location")}</h2>
            <p className="text-sm text-[#5F5968]">{t("location_permission_hint")}</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={useLocation} disabled={locationState === "loading"}>
            {locationState === "loading" ? t("getting_location") : t("use_my_location")}
          </button>
        </div>
        {locationState === "granted" && <p className="text-sm font-medium text-success" role="status">Location is used for sorting only; it is not stored.</p>}
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm font-medium text-ink">City<input className="input mt-1" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Addis Ababa" /></label>
          <label className="text-sm font-medium text-ink">Region<input className="input mt-1" value={region} onChange={(e) => setRegion(e.target.value)} placeholder="Region" /></label>
          <label className="text-sm font-medium text-ink">Area<input className="input mt-1" value={area} onChange={(e) => setArea(e.target.value)} placeholder="Area or neighborhood" /></label>
        </div>
        <button type="button" className="btn btn-primary" onClick={load}>Search support</button>
      </section>

      {error && <div className="rounded-card border border-[#F2B8B5] bg-emergency-soft p-4 text-sm" role="alert">{error}</div>}

      <section id="police" className="space-y-4" aria-labelledby="police-heading">
        <h2 id="police-heading" className="text-2xl font-bold text-ink">Nearest Police Stations</h2>
        {loading ? <DirectorySkeleton /> : police.length === 0 ? <EmptyState /> : (
          <div className="grid gap-4 sm:grid-cols-2">
            {police.map((item) => (
              <FacilityCard key={item.id} item={item} expanded={expanded === item.id} onToggle={() => setExpanded(expanded === item.id ? null : item.id)} directionsUrl={directionsUrl(item)} />
            ))}
          </div>
        )}
      </section>

      <section id="centers" className="space-y-4" aria-labelledby="centers-heading">
        <h2 id="centers-heading" className="text-2xl font-bold text-ink">Nearest One-Stop and Medical Services</h2>
        {loading ? <DirectorySkeleton /> : centers.length === 0 ? <EmptyState /> : (
          <div className="grid gap-4 sm:grid-cols-2">
            {centers.map((item) => (
              <FacilityCard key={item.id} item={item} expanded={expanded === item.id} onToggle={() => setExpanded(expanded === item.id ? null : item.id)} directionsUrl={directionsUrl(item)} />
            ))}
          </div>
        )}
      </section>

      <section id="immediate" className="space-y-4" aria-labelledby="immediate-heading">
        <div className="rounded-card border border-emergency/20 bg-emergency-soft p-5">
          <h2 id="immediate-heading" className="text-2xl font-bold text-emergency">Get Immediate Support – Call and USSD Services</h2>
          <p className="mt-1 text-sm text-[#5F5968]">Listed codes and numbers are pending verification. Call only services you know are confirmed and safe for you.</p>
        </div>
        {loading ? <DirectorySkeleton /> : contacts.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {contacts.map((contact) => (
              <article key={contact.id} className={`card p-5 ${/police/i.test(contact.name) ? "border-2 border-emergency" : ""}`}>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-bold text-ink">{contact.name}</h3>
                  {contact.isDemo && <span className="rounded-full bg-warning-soft px-2 py-1 text-xs font-bold text-warning">Demo</span>}
                </div>
                <p className="mt-3 text-2xl font-bold text-primary" aria-label={`Number ${contact.number}`}>{contact.number}</p>
                <p className="mt-2 text-sm text-[#5F5968]">{contact.description || "Service description pending verification."}</p>
                <span className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${verificationClass(contact.verificationStatus as Facility["verificationStatus"])}`}>
                  {verificationLabels[contact.verificationStatus as Facility["verificationStatus"]]}
                </span>
                {contact.verificationStatus !== "VERIFIED" && <p className="mt-2 text-xs text-[#66606F]">Verification status pending. Do not assume this is callable or active.</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  {contact.isCallable && contact.verificationStatus === "VERIFIED" && (
                    <a className="btn btn-emergency no-underline" href={`tel:${contact.number.replace(/[^+\d]/g, "")}`}>Call Now</a>
                  )}
                  <button type="button" className="btn btn-secondary" onClick={() => copyNumber(contact)}>{copied === contact.id ? "Copied" : "Copy Number"}</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function DirectorySkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2" aria-label="Loading support directory">
      {[1, 2].map((n) => <div key={n} className="card h-44 animate-pulse bg-[#F3F0F5]" />)}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="card p-8 text-center">
      <p className="font-semibold text-ink">No facilities found</p>
      <p className="mt-1 text-sm text-[#5F5968]">Try another city or region. Support services may not have verified listings here yet.</p>
    </div>
  );
}

function FacilityCard({ item, expanded, onToggle, directionsUrl }: { item: Facility; expanded: boolean; onToggle: () => void; directionsUrl: string }) {
  const serviceItems = Array.isArray(item.services) ? item.services as Array<{ name?: string; availability?: "AVAILABLE" | "NOT_AVAILABLE" | "NOT_VERIFIED" }> : [];
  const serviceStatus = (name: string) => {
    const match = serviceItems.find((service) => service.name === name);
    if (match?.availability === "AVAILABLE") return "Available";
    if (match?.availability === "NOT_AVAILABLE") return "Not available";
    return "Information not verified";
  };
  return (
    <article className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-ink">{item.name}</h3>
          {item.nameAm && <p className="text-sm text-[#5F5968]">{item.nameAm}</p>}
        </div>
        {item.isDemo && <span className="rounded-full bg-warning-soft px-2 py-1 text-xs font-bold text-warning">Demo data</span>}
      </div>
      <div className="mt-3 space-y-2 text-sm text-[#5F5968]">
        {item.address && <p>{item.address}</p>}
        {item.city && <p>{[item.area, item.city, item.region].filter(Boolean).join(", ")}</p>}
        {item.distanceKm !== null && <p className="font-medium text-ink">{item.distanceKm < 1 ? "< 1 km away" : `${item.distanceKm.toFixed(1)} km away`}</p>}
        {item.phone && <p>Phone: {item.phone}</p>}
      </div>
      <span className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${verificationClass(item.verificationStatus)}`}>{verificationLabels[item.verificationStatus]}</span>
      <div className="mt-4 flex flex-wrap gap-2">
        <a className="btn btn-secondary no-underline" href={directionsUrl} target="_blank" rel="noreferrer">Directions</a>
        <button type="button" className="btn btn-primary" onClick={onToggle} aria-expanded={expanded}>{expanded ? "View Less" : "View More"}</button>
      </div>
      {expanded && (
        <div className="mt-4 border-t border-[#E5E1EA] pt-4 text-sm">
          {item.description && <p className="text-[#5F5968]">{item.description}</p>}
          <dl className="mt-3 grid gap-2">
            {item.phone && <div><dt className="font-semibold">Contact</dt><dd>{item.phone}</dd></div>}
            {item.operatingHours && <div><dt className="font-semibold">Operating hours</dt><dd>{item.operatingHours}</dd></div>}
          </dl>
          {item.category !== "POLICE" && (
            <div className="mt-3">
              <p className="font-semibold">Service availability</p>
              <ul className="mt-1 list-disc pl-5 text-[#5F5968]">
                {["Medical assistance","Psychological counseling","Legal assistance","Police support","Survivor referral","Emergency assistance"].map((service) => (
                  <li key={service}>{service}: <strong>{serviceStatus(service)}</strong></li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
