"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type EducationItem = {
  id: string;
  category: string;
  resourceType: "ARTICLE" | "VIDEO" | "EXTERNAL_LINK" | "ILLUSTRATION";
  status: "DRAFT" | "IN_REVIEW" | "PUBLISHED" | "ARCHIVED";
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
  updatedAt: string;
};

const CATEGORIES = [
  { value: "UNDERSTANDING_GBV", label: "Understanding GBV" },
  { value: "TYPES_AND_SIGNS", label: "Types and Warning Signs" },
  { value: "PROTECTION_AND_SAFETY", label: "How to Protect Yourself & Others" },
  { value: "PREVENTION", label: "Preventing GBV" },
  { value: "REPORTING", label: "How to Report GBV" },
  { value: "SUPPORTING_SURVIVORS", label: "Supporting Survivors" },
  { value: "ETHIOPIA_RESOURCES", label: "Ethiopian GBV Awareness Resources" },
];

const EMPTY_FORM = {
  category: "ETHIOPIA_RESOURCES",
  resourceType: "ARTICLE" as EducationItem["resourceType"],
  status: "DRAFT" as EducationItem["status"],
  titleEn: "",
  titleAm: "",
  summaryEn: "",
  summaryAm: "",
  contentEn: "",
  contentAm: "",
  imageUrl: "",
  videoUrl: "",
  externalUrl: "",
  isMedicalOrLegalDisclaimer: true,
};

export default function StaffEducationPage() {
  const router = useRouter();
  const [items, setItems] = useState<EducationItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = async () => {
    const me = await fetch("/api/staff/me", { cache: "no-store" });
    const meData = await me.json();
    if (!me.ok || meData.user?.role !== "ADMIN") {
      router.push("/staff/dashboard");
      return;
    }
    const res = await fetch("/api/education?includeAll=true", { cache: "no-store" });
    const data = await res.json();
    if (res.ok && data.ok) {
      setItems(data.items || []);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    const url = editingId ? `/api/education/${editingId}` : "/api/education";
    const method = editingId ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.message || "Could not save educational resource.");
    } else {
      setNotice(editingId ? "Resource updated." : "Resource created.");
      setEditingId(null);
      setForm(EMPTY_FORM);
      await load();
    }
    setSaving(false);
  };

  const startEdit = (item: EducationItem) => {
    setEditingId(item.id);
    setForm({
      category: item.category,
      resourceType: item.resourceType,
      status: item.status,
      titleEn: item.titleEn,
      titleAm: item.titleAm,
      summaryEn: item.summaryEn,
      summaryAm: item.summaryAm,
      contentEn: item.contentEn,
      contentAm: item.contentAm,
      imageUrl: item.imageUrl,
      videoUrl: item.videoUrl,
      externalUrl: item.externalUrl,
      isMedicalOrLegalDisclaimer: item.isMedicalOrLegalDisclaimer,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const quickStatus = async (id: string, status: EducationItem["status"]) => {
    setError("");
    const res = await fetch(`/api/education/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) setError("Could not update publication status.");
    await load();
  };

  const removeItem = async (id: string) => {
    if (!window.confirm("Delete this educational resource?")) return;
    const res = await fetch(`/api/education/${id}`, { method: "DELETE" });
    if (!res.ok) setError("Could not delete resource.");
    await load();
  };

  return (
    <div className="max-w-[960px] mx-auto space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">Safety Education Content Manager</h1>
          <p className="text-sm text-[#5F5968]">
            Create, translate (English & አማርኛ), review, and publish GBV educational materials.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/safety-note" className="btn btn-secondary no-underline py-2 min-h-[42px] text-sm">
            View Public Safety Note
          </Link>
          <button
            type="button"
            className="btn btn-secondary py-2 min-h-[42px] text-sm"
            onClick={() => router.push("/staff/dashboard")}
          >
            ← Back to Dashboard
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-[#F2B8B5] bg-emergency-soft p-3 text-sm text-emergency" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-md border border-success/30 bg-success-soft p-3 text-sm text-success" role="status">
          {notice}
        </div>
      )}

      {/* Create / Edit Form */}
      <form onSubmit={handleSubmit} className="card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">
            {editingId ? "Edit Educational Resource" : "Create New Educational Resource"}
          </h2>
          {editingId && (
            <button
              type="button"
              className="btn btn-ghost text-sm py-1 min-h-[36px]"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
              }}
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="field-label text-sm" htmlFor="edu-cat">Category</label>
            <select
              id="edu-cat"
              className="input py-2 min-h-[42px] text-sm"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label text-sm" htmlFor="edu-type">Resource Type</label>
            <select
              id="edu-type"
              className="input py-2 min-h-[42px] text-sm"
              value={form.resourceType}
              onChange={(e) => setForm({ ...form, resourceType: e.target.value as EducationItem["resourceType"] })}
            >
              <option value="ARTICLE">Article</option>
              <option value="VIDEO">Educational Video</option>
              <option value="EXTERNAL_LINK">Verified External Resource</option>
              <option value="ILLUSTRATION">Illustration / Infographic</option>
            </select>
          </div>
          <div>
            <label className="field-label text-sm" htmlFor="edu-status">Review & Publish Status</label>
            <select
              id="edu-status"
              className="input py-2 min-h-[42px] text-sm"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as EducationItem["status"] })}
            >
              <option value="DRAFT">Draft</option>
              <option value="IN_REVIEW">In Review</option>
              <option value="PUBLISHED">Published</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-primary">English Version</h3>
            <div>
              <label className="field-label text-sm" htmlFor="title-en">Title (English) *</label>
              <input
                id="title-en"
                required
                className="input py-2 min-h-[42px] text-sm"
                value={form.titleEn}
                onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
              />
            </div>
            <div>
              <label className="field-label text-sm" htmlFor="summary-en">Short Summary (English)</label>
              <textarea
                id="summary-en"
                rows={2}
                className="input py-2 text-sm"
                value={form.summaryEn}
                onChange={(e) => setForm({ ...form, summaryEn: e.target.value })}
              />
            </div>
            <div>
              <label className="field-label text-sm" htmlFor="content-en">Full Educational Content (English)</label>
              <textarea
                id="content-en"
                rows={4}
                className="input py-2 text-sm"
                value={form.contentEn}
                onChange={(e) => setForm({ ...form, contentEn: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-primary">Amharic Version (አማርኛ)</h3>
            <div>
              <label className="field-label text-sm" htmlFor="title-am">Title (አማርኛ)</label>
              <input
                id="title-am"
                className="input py-2 min-h-[42px] text-sm"
                value={form.titleAm}
                onChange={(e) => setForm({ ...form, titleAm: e.target.value })}
              />
            </div>
            <div>
              <label className="field-label text-sm" htmlFor="summary-am">Short Summary (አማርኛ)</label>
              <textarea
                id="summary-am"
                rows={2}
                className="input py-2 text-sm"
                value={form.summaryAm}
                onChange={(e) => setForm({ ...form, summaryAm: e.target.value })}
              />
            </div>
            <div>
              <label className="field-label text-sm" htmlFor="content-am">Full Educational Content (አማርኛ)</label>
              <textarea
                id="content-am"
                rows={4}
                className="input py-2 text-sm"
                value={form.contentAm}
                onChange={(e) => setForm({ ...form, contentAm: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="field-label text-sm" htmlFor="img-url">Image / Illustration URL (optional)</label>
            <input
              id="img-url"
              type="url"
              className="input py-2 min-h-[42px] text-sm"
              placeholder="https://..."
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            />
          </div>
          <div>
            <label className="field-label text-sm" htmlFor="vid-url">Video URL (optional)</label>
            <input
              id="vid-url"
              type="url"
              className="input py-2 min-h-[42px] text-sm"
              placeholder="https://..."
              value={form.videoUrl}
              onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
            />
          </div>
          <div>
            <label className="field-label text-sm" htmlFor="ext-url">Verified External URL (optional)</label>
            <input
              id="ext-url"
              type="url"
              className="input py-2 min-h-[42px] text-sm"
              placeholder="https://..."
              value={form.externalUrl}
              onChange={(e) => setForm({ ...form, externalUrl: e.target.value })}
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={form.isMedicalOrLegalDisclaimer}
            onChange={(e) => setForm({ ...form, isMedicalOrLegalDisclaimer: e.target.checked })}
          />
          <span>Show educational-only (non-medical / non-legal advice) disclaimer</span>
        </label>

        <button type="submit" disabled={saving} className="btn btn-primary py-2.5 px-5 min-h-[44px] text-sm">
          {saving ? "Saving..." : editingId ? "Save Changes" : "Create Resource"}
        </button>
      </form>

      {/* Existing Resources List */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold text-ink">All Educational Resources ({items.length})</h2>
        {items.length === 0 ? (
          <div className="card p-5 text-sm text-[#5F5968]">No educational resources found yet.</div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold px-2 py-0.5 rounded bg-primary-soft text-primary">
                      {item.category}
                    </span>
                    <span className="font-semibold px-2 py-0.5 rounded bg-info-soft text-info">
                      {item.resourceType}
                    </span>
                    <span
                      className={`font-semibold px-2 py-0.5 rounded ${
                        item.status === "PUBLISHED"
                          ? "bg-success-soft text-success"
                          : item.status === "IN_REVIEW"
                            ? "bg-warning-soft text-warning"
                            : "bg-[#F2F4F7] text-[#344054]"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="font-bold text-ink">{item.titleEn}</p>
                  {item.titleAm && <p className="text-sm text-[#5F5968]">{item.titleAm}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="btn btn-secondary py-1.5 px-3 min-h-[38px] text-xs"
                  >
                    Edit
                  </button>
                  {item.status !== "PUBLISHED" ? (
                    <button
                      type="button"
                      onClick={() => quickStatus(item.id, "PUBLISHED")}
                      className="btn btn-primary py-1.5 px-3 min-h-[38px] text-xs"
                    >
                      Publish
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => quickStatus(item.id, "DRAFT")}
                      className="btn btn-secondary py-1.5 px-3 min-h-[38px] text-xs"
                    >
                      Unpublish
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="btn btn-ghost text-emergency py-1.5 px-2.5 min-h-[38px] text-xs"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
