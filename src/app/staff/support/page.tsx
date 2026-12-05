"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Facility = { id: string; name: string; category: string; city: string; region: string; address: string; phone: string; verificationStatus: string; active: boolean };
type Contact = { id: string; name: string; number: string; contactType: string; isCallable: boolean; verificationStatus: string; active: boolean };

export default function StaffSupportDirectoryPage() {
  const router = useRouter();
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [facilityForm, setFacilityForm] = useState({ name: "", category: "POLICE", city: "", region: "", address: "", phone: "", verificationStatus: "PENDING_VERIFICATION", isDemo: false });
  const [contactForm, setContactForm] = useState({ name: "", number: "", category: "OTHER", description: "", contactType: "OTHER", isCallable: false, verificationStatus: "PENDING_VERIFICATION", isDemo: false });

  const load = async () => {
    const me = await fetch("/api/staff/me", { cache: "no-store" });
    const meData = await me.json();
    if (!me.ok || meData.user?.role !== "ADMIN") {
      router.push("/staff/dashboard");
      return;
    }
    const res = await fetch("/api/support/directory?includeInactive=true", { cache: "no-store" });
    const data = await res.json();
    if (res.ok) {
      setFacilities(data.facilities || []);
      setContacts(data.contacts || []);
    }
  };

  useEffect(() => { void load(); }, []);

  const addFacility = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const res = await fetch("/api/support/directory", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(facilityForm) });
    const data = await res.json();
    if (!res.ok) setError(data.message || "Could not add facility.");
    else {
      setFacilityForm({ name: "", category: "POLICE", city: "", region: "", address: "", phone: "", verificationStatus: "PENDING_VERIFICATION", isDemo: false });
      await load();
    }
    setSaving(false);
  };

  const addContact = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const res = await fetch("/api/support/contacts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(contactForm) });
    const data = await res.json();
    if (!res.ok) setError(data.message || "Could not add contact.");
    else await load();
    setSaving(false);
  };

  const removeFacility = async (id: string) => {
    await fetch(`/api/support/directory/${id}`, { method: "DELETE" });
    await load();
  };
  const editFacility = async (item: Facility) => {
    const name = window.prompt("Facility name", item.name);
    if (!name) return;
    const verificationStatus = window.prompt("Status: PENDING_VERIFICATION, VERIFIED, NEEDS_UPDATING, or REJECTED", item.verificationStatus);
    if (!verificationStatus) return;
    const res = await fetch(`/api/support/directory/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, verificationStatus }),
    });
    if (!res.ok) setError("Could not update facility.");
    await load();
  };
  const removeContact = async (id: string) => {
    await fetch(`/api/support/contacts/${id}`, { method: "DELETE" });
    await load();
  };
  const editContact = async (item: Contact) => {
    const name = window.prompt("Organization name", item.name);
    if (!name) return;
    const number = window.prompt("Number or code", item.number);
    if (!number) return;
    const verificationStatus = window.prompt("Status: PENDING_VERIFICATION, VERIFIED, NEEDS_UPDATING, or REJECTED", item.verificationStatus);
    if (!verificationStatus) return;
    const res = await fetch(`/api/support/contacts/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, number, verificationStatus }),
    });
    if (!res.ok) setError("Could not update contact.");
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-bold uppercase tracking-wide text-primary">Administration</p>
        <h1 className="text-3xl font-bold text-ink">Support Directory</h1>
        <p className="text-sm text-[#5B3B6B]">Add, verify, and remove support directory records. Changes are audited.</p>
      </div>
      {error && <div className="rounded-card border border-emergency/20 bg-emergency-soft p-4 text-sm" role="alert">{error}</div>}

      <section className="card p-5 space-y-4">
        <h2 className="text-xl font-bold">Add facility</h2>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={addFacility}>
          <label className="text-sm font-medium">Name<input className="input mt-1" required value={facilityForm.name} onChange={(e) => setFacilityForm({ ...facilityForm, name: e.target.value })} /></label>
          <label className="text-sm font-medium">Category<select className="input mt-1" value={facilityForm.category} onChange={(e) => setFacilityForm({ ...facilityForm, category: e.target.value })}><option value="POLICE">Police</option><option value="ONE_STOP_CENTER">One-Stop Center</option><option value="HOSPITAL">Hospital</option><option value="LEGAL">Legal</option><option value="MEDICAL">Medical</option><option value="OTHER">Other</option></select></label>
          <label className="text-sm font-medium">City<input className="input mt-1" value={facilityForm.city} onChange={(e) => setFacilityForm({ ...facilityForm, city: e.target.value })} /></label>
          <label className="text-sm font-medium">Region<input className="input mt-1" value={facilityForm.region} onChange={(e) => setFacilityForm({ ...facilityForm, region: e.target.value })} /></label>
          <label className="text-sm font-medium sm:col-span-2">Address<input className="input mt-1" value={facilityForm.address} onChange={(e) => setFacilityForm({ ...facilityForm, address: e.target.value })} /></label>
          <label className="text-sm font-medium">Phone<input className="input mt-1" value={facilityForm.phone} onChange={(e) => setFacilityForm({ ...facilityForm, phone: e.target.value })} /></label>
          <label className="text-sm font-medium">Verification<select className="input mt-1" value={facilityForm.verificationStatus} onChange={(e) => setFacilityForm({ ...facilityForm, verificationStatus: e.target.value })}><option value="PENDING_VERIFICATION">Pending verification</option><option value="VERIFIED">Verified</option><option value="NEEDS_UPDATING">Needs updating</option><option value="REJECTED">Rejected</option></select></label>
          <button className="btn btn-primary sm:col-span-2" disabled={saving}>Add facility</button>
        </form>
      </section>

      <section className="card p-5 space-y-3">
        <h2 className="text-xl font-bold">Facilities</h2>
        {facilities.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E1EA] py-3">
            <div><p className="font-semibold">{item.name}</p><p className="text-sm text-[#5B3B6B]">{item.category} · {item.city || item.region || "Location pending"} · {item.verificationStatus}</p></div>
            <div className="flex gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => editFacility(item)}>Edit</button>
              <button type="button" className="btn btn-secondary" onClick={() => removeFacility(item.id)}>Remove</button>
            </div>
          </div>
        ))}
      </section>

      <section className="card p-5 space-y-4">
        <h2 className="text-xl font-bold">Add call or USSD contact</h2>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={addContact}>
          <label className="text-sm font-medium">Organization<input className="input mt-1" required value={contactForm.name} onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })} /></label>
          <label className="text-sm font-medium">Number or code<input className="input mt-1" required value={contactForm.number} onChange={(e) => setContactForm({ ...contactForm, number: e.target.value })} /></label>
          <label className="text-sm font-medium">Contact type<select className="input mt-1" value={contactForm.contactType} onChange={(e) => setContactForm({ ...contactForm, contactType: e.target.value })}><option value="OTHER">Not yet verified</option><option value="PHONE">Phone</option><option value="USSD">USSD</option></select></label>
          <label className="text-sm font-medium">Verification<select className="input mt-1" value={contactForm.verificationStatus} onChange={(e) => setContactForm({ ...contactForm, verificationStatus: e.target.value })}><option value="PENDING_VERIFICATION">Pending verification</option><option value="VERIFIED">Verified</option><option value="NEEDS_UPDATING">Needs updating</option><option value="REJECTED">Rejected</option></select></label>
          <label className="text-sm font-medium sm:col-span-2">Description<input className="input mt-1" value={contactForm.description} onChange={(e) => setContactForm({ ...contactForm, description: e.target.value })} /></label>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={contactForm.isCallable} onChange={(e) => setContactForm({ ...contactForm, isCallable: e.target.checked })} /> Confirmed callable phone number</label>
          <button className="btn btn-primary sm:col-span-2" disabled={saving}>Add contact</button>
        </form>
      </section>

      <section className="card p-5 space-y-3">
        <h2 className="text-xl font-bold">Contacts</h2>
        {contacts.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E1EA] py-3">
            <div><p className="font-semibold">{item.name}</p><p className="text-sm text-[#5B3B6B]">{item.number} · {item.contactType} · {item.verificationStatus}</p></div>
            <div className="flex gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => editContact(item)}>Edit</button>
              <button type="button" className="btn btn-secondary" onClick={() => removeContact(item.id)}>Remove</button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
