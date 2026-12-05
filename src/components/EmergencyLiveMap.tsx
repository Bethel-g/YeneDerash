"use client";

import { useEffect, useRef, useState } from "react";
import type { CircleMarker, Map as LeafletMap } from "leaflet";
import { useI18n } from "@/components/LanguageProvider";

export type LiveLocation = {
  lat: number;
  lng: number;
  accuracy: number | null;
  capturedAt: string;
  receivedAt: string;
};

export function EmergencyLiveMap({
  survivor,
  supporter,
}: {
  survivor: LiveLocation | null;
  supporter: LiveLocation | null;
}) {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const survivorMarkerRef = useRef<CircleMarker | null>(null);
  const supporterMarkerRef = useRef<CircleMarker | null>(null);
  const [leaflet, setLeaflet] = useState<typeof import("leaflet") | null>(null);

  useEffect(() => {
    let active = true;
    void import("leaflet").then((module) => {
      if (active) setLeaflet(module);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!leaflet || !containerRef.current || mapRef.current) return;

    const map = leaflet.map(containerRef.current, { scrollWheelZoom: false });
    leaflet.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);
    map.setView([9.03, 38.74], 6);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      survivorMarkerRef.current = null;
      supporterMarkerRef.current = null;
    };
  }, [leaflet]);

  useEffect(() => {
    const map = mapRef.current;
    if (!leaflet || !map) return;

    const updateMarker = (
      current: CircleMarker | null,
      location: LiveLocation | null,
      color: string,
      label: string,
    ) => {
      if (!location) {
        current?.remove();
        return null;
      }
      if (current) {
        current.setLatLng([location.lat, location.lng]);
        return current;
      }
      const marker = leaflet.circleMarker([location.lat, location.lng], {
        radius: 9,
        color: "#FFFFFF",
        weight: 3,
        fillColor: color,
        fillOpacity: 1,
      }).bindTooltip(label).addTo(map);
      const element = marker.getElement();
      if (element) {
        element.setAttribute("tabindex", "0");
        element.setAttribute("aria-label", label);
      }
      return marker;
    };

    survivorMarkerRef.current = updateMarker(
      survivorMarkerRef.current,
      survivor,
      "#B42318",
      t("survivor_location"),
    );
    supporterMarkerRef.current = updateMarker(
      supporterMarkerRef.current,
      supporter,
      "#6941C6",
      t("supporter_location"),
    );

    const points = [survivor, supporter].filter((point): point is LiveLocation => point !== null);
    if (points.length === 2) {
      map.fitBounds(points.map((point) => [point.lat, point.lng] as [number, number]), {
        padding: [30, 30],
        maxZoom: 15,
      });
    } else if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 15);
    }
  }, [leaflet, survivor, supporter, t]);

  return (
    <div
      ref={containerRef}
      className="h-[320px] w-full rounded-control border border-border bg-[#F3F4F6]"
      role="region"
      aria-label={t("live_map")}
    />
  );
}

type DirectoryContact = {
  name: string;
  number: string;
  category?: string;
  contactType?: string;
  isCallable?: boolean;
  phoneCallable?: boolean;
  verificationStatus: string;
  active: boolean;
  isDemo?: boolean;
};

function isVerifiedCallableContact(value: unknown): value is DirectoryContact {
  if (!value || typeof value !== "object") return false;
  const contact = value as DirectoryContact;
  return Boolean(
    contact.active &&
    !contact.isDemo &&
    contact.verificationStatus === "VERIFIED" &&
    (contact.phoneCallable || contact.isCallable) &&
    (contact.contactType === undefined || contact.contactType === "PHONE") &&
    contact.name?.trim() &&
    contact.number?.trim(),
  );
}

export function EmergencyLocationFallback({
  reference,
  code,
  referralId,
  initialLandmark = "",
  onSaved,
}: {
  reference: string;
  code: string;
  referralId: string;
  initialLandmark?: string;
  onSaved?: () => void;
}) {
  const { t } = useI18n();
  const [landmark, setLandmark] = useState(initialLandmark);
  const [contact, setContact] = useState<DirectoryContact | null>(null);
  const [contactCached, setContactCached] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    setLandmark(initialLandmark);
  }, [initialLandmark]);

  useEffect(() => {
    let active = true;
    try {
      const cached = JSON.parse(localStorage.getItem("yenederash_verified_emergency_contact") || "null") as
        | { savedAt: number; contact: unknown }
        | null;
      if (
        cached &&
        Date.now() - cached.savedAt < 24 * 60 * 60 * 1000 &&
        isVerifiedCallableContact(cached.contact)
      ) {
        setContact(cached.contact);
        setContactCached(true);
      }
    } catch {
      localStorage.removeItem("yenederash_verified_emergency_contact");
    }

    void fetch("/api/support/directory", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load the verified contact directory.");
        return response.json();
      })
      .then((data) => {
        const facilities: DirectoryContact[] = (data.facilities || []).map((item: DirectoryContact & { phone: string }) => ({
          ...item,
          number: item.phone,
          isCallable: item.phoneCallable,
        }));
        const contacts: DirectoryContact[] = data.contacts || [];
        const callable = [...facilities, ...contacts]
          .filter(isVerifiedCallableContact)
          .sort((a, b) => {
            const aPriority = /emergency|police/i.test(`${a.category || ""} ${a.name}`) ? 0 : 1;
            const bPriority = /emergency|police/i.test(`${b.category || ""} ${b.name}`) ? 0 : 1;
            return aPriority - bPriority || a.name.localeCompare(b.name);
          });
        if (active) {
          const verifiedContact = callable[0] || null;
          setContact(verifiedContact);
          setContactCached(false);
          if (verifiedContact) {
            localStorage.setItem(
              "yenederash_verified_emergency_contact",
              JSON.stringify({ savedAt: Date.now(), contact: verifiedContact }),
            );
          } else {
            localStorage.removeItem("yenederash_verified_emergency_contact");
          }
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const saveLandmark = async () => {
    setSaving(true);
    setSaveMessage("");
    try {
      const response = await fetch("/api/reports/emergency/landmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference, code, referralId, landmark }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.message || "Could not save the landmark.");
      setSaveMessage(t("landmark_saved"));
      onSaved?.();
    } catch (error) {
      setSaveMessage(error instanceof Error ? error.message : t("landmark_not_synced"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-card border border-[#F0D68A] bg-warning-soft p-4 space-y-3">
      <h3 className="font-semibold text-ink">{t("location_fallback_title")}</h3>
      <label htmlFor="emergency-landmark" className="field-label">{t("landmark_label")}</label>
      <textarea
        id="emergency-landmark"
        className="input min-h-[72px]"
        value={landmark}
        onChange={(event) => setLandmark(event.target.value)}
        maxLength={200}
        placeholder={t("landmark_placeholder")}
      />
      <button type="button" className="btn btn-secondary min-h-[48px]" onClick={saveLandmark} disabled={saving}>
        {saving ? t("saving") : t("save_landmark")}
      </button>
      {saveMessage && <p className="text-sm text-ink" role="status">{saveMessage}</p>}
      {contact ? (
        <>
          {contactCached && <p className="text-sm text-[#5B3B6B]">{t("contact_cached")}</p>}
          <p className="text-base text-ink">
            {t("call_verified_contact")}:{" "}
            <a className="font-bold underline focus-visible:outline focus-visible:outline-2" href={`tel:${contact.number.replace(/[^+0-9*#]/g, "")}`}>
              {contact.name} — {contact.number}
            </a>
          </p>
        </>
      ) : (
        <p className="text-sm text-[#5B3B6B]">{t("no_verified_phone")}</p>
      )}
    </div>
  );
}
