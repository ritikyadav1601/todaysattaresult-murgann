"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FiPlus, FiTrash2, FiArrowUp, FiArrowDown } from "react-icons/fi";
import { loadHomepageSeo, revalidateSite, saveHomepageSeo } from "@/lib/cms-client";
import { DEFAULT_HOMEPAGE_SEO, SITE_URL, fillYear, type HomepageSeoConfig } from "@/lib/cms-types";
import { Card, CharCount, Field, PageHeader, SaveBar, btnDanger, btnSecondary, inputCls } from "@/components/admin/ui";

function move<T>(list: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export default function AdminSeoPage() {
  const [data, setData] = useState<HomepageSeoConfig>(DEFAULT_HOMEPAGE_SEO);
  const [keywordsText, setKeywordsText] = useState("");
  const [original, setOriginal] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadHomepageSeo()
      .then((d) => {
        setData(d);
        setKeywordsText(d.keywords.join(", "));
        setOriginal(JSON.stringify(d));
      })
      .catch(() => toast.error("Failed to load SEO settings"))
      .finally(() => setLoading(false));
  }, []);

  const current: HomepageSeoConfig = {
    ...data,
    keywords: keywordsText.split(",").map((k) => k.trim()).filter(Boolean),
  };
  const dirty = JSON.stringify(current) !== original;
  const set = <K extends keyof HomepageSeoConfig>(key: K, value: HomepageSeoConfig[K]) =>
    setData((d) => ({ ...d, [key]: value }));

  async function handleSave() {
    if (!current.metaTitle.trim()) return toast.error("Meta title is required");
    if (!current.metaDescription.trim()) return toast.error("Meta description is required");
    if (!current.h1.trim()) return toast.error("H1 heading is required");
    const clean: HomepageSeoConfig = {
      ...current,
      sections: current.sections.filter((s) => s.heading.trim() || s.body.trim()),
      faqs: current.faqs.filter((f) => f.question.trim() && f.answer.trim()),
    };
    setSaving(true);
    try {
      await saveHomepageSeo(clean);
      await revalidateSite();
      setData(clean);
      setOriginal(JSON.stringify(clean));
      toast.success("Homepage SEO published");
    } catch {
      toast.error("Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-sm text-gray-500 pt-10 md:pt-0">Loading...</p>;

  const titlePreview = fillYear(current.metaTitle);
  const descPreview = fillYear(current.metaDescription);

  return (
    <div>
      <PageHeader
        title="Homepage SEO"
        subtitle="Meta tags, H1, SEO article and FAQs for the homepage. Write {year} anywhere and it becomes the current year automatically."
      />

      <div className="space-y-6">
        <Card title="Google search preview">
          <div className="max-w-2xl rounded-lg border border-gray-200 p-4 bg-white">
            <p className="text-xs text-gray-600">{SITE_URL.replace("https://", "")}</p>
            <p className="text-[#1a0dab] text-lg leading-snug mt-1 line-clamp-1">{titlePreview || "Title"}</p>
            <p className="text-sm text-gray-600 mt-1 line-clamp-2">{descPreview || "Description"}</p>
          </div>
        </Card>

        <Card title="Meta tags">
          <div className="space-y-4">
            <Field label="Meta title" hint="Best 50–60 characters. Main keyword first.">
              <input className={inputCls} value={data.metaTitle} onChange={(e) => set("metaTitle", e.target.value)} />
              <div className="text-right"><CharCount value={titlePreview} max={60} /></div>
            </Field>
            <Field label="Meta description" hint="Best 140–160 characters.">
              <textarea className={`${inputCls} resize-none`} rows={3} value={data.metaDescription} onChange={(e) => set("metaDescription", e.target.value)} />
              <div className="text-right"><CharCount value={descPreview} max={160} /></div>
            </Field>
            <Field label="Keywords (comma-separated)">
              <textarea className={`${inputCls} resize-none`} rows={3} value={keywordsText} onChange={(e) => setKeywordsText(e.target.value)} />
            </Field>
            <Field label="Social share image URL (optional)" hint="1200×630 image used by WhatsApp / Facebook / Telegram previews">
              <input className={inputCls} value={data.ogImage} onChange={(e) => set("ogImage", e.target.value)} placeholder="https://..." />
            </Field>
          </div>
        </Card>

        <Card title="Page headings">
          <div className="space-y-4">
            <Field label="H1 heading (hero)">
              <input className={inputCls} value={data.h1} onChange={(e) => set("h1", e.target.value)} />
            </Field>
            <Field label="Hero sub-heading (optional)">
              <input className={inputCls} value={data.heroSubtitle} onChange={(e) => set("heroSubtitle", e.target.value)} />
            </Field>
            <Field label="Short disclaimer (under hero)">
              <textarea className={`${inputCls} resize-none`} rows={2} value={data.disclaimerShort} onChange={(e) => set("disclaimerShort", e.target.value)} />
            </Field>
          </div>
        </Card>

        <Card
          title={`SEO article (${data.sections.length} sections)`}
          description="Shown at the bottom of the homepage. Each section is an H2 + text. Leave a blank line between paragraphs."
          actions={
            <button className={btnSecondary} onClick={() => set("sections", [...data.sections, { heading: "", body: "" }])}>
              <FiPlus /> Add section
            </button>
          }
        >
          <Field label="Article title (H2)" className="mb-4">
            <input className={inputCls} value={data.contentTitle} onChange={(e) => set("contentTitle", e.target.value)} />
          </Field>
          <div className="space-y-4">
            {data.sections.map((s, i) => (
              <div key={i} className="border border-gray-200 rounded-lg p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    className={`${inputCls} font-semibold`}
                    placeholder="Section heading"
                    value={s.heading}
                    onChange={(e) => set("sections", data.sections.map((x, j) => (j === i ? { ...x, heading: e.target.value } : x)))}
                  />
                  <ReorderButtons i={i} n={data.sections.length} onMove={(dir) => set("sections", move(data.sections, i, dir))} />
                  <button className={btnDanger} onClick={() => set("sections", data.sections.filter((_, j) => j !== i))} aria-label="Remove section">
                    <FiTrash2 />
                  </button>
                </div>
                <textarea
                  className={`${inputCls} resize-y`}
                  rows={4}
                  placeholder="Section text"
                  value={s.body}
                  onChange={(e) => set("sections", data.sections.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)))}
                />
              </div>
            ))}
          </div>
        </Card>

        <Card
          title={`FAQs (${data.faqs.length})`}
          description="Shown on the page and added as FAQPage structured data for Google rich results."
          actions={
            <button className={btnSecondary} onClick={() => set("faqs", [...data.faqs, { question: "", answer: "" }])}>
              <FiPlus /> Add FAQ
            </button>
          }
        >
          <div className="space-y-4">
            {data.faqs.map((f, i) => (
              <div key={i} className="border border-gray-200 rounded-lg p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    className={`${inputCls} font-semibold`}
                    placeholder="Question"
                    value={f.question}
                    onChange={(e) => set("faqs", data.faqs.map((x, j) => (j === i ? { ...x, question: e.target.value } : x)))}
                  />
                  <ReorderButtons i={i} n={data.faqs.length} onMove={(dir) => set("faqs", move(data.faqs, i, dir))} />
                  <button className={btnDanger} onClick={() => set("faqs", data.faqs.filter((_, j) => j !== i))} aria-label="Remove FAQ">
                    <FiTrash2 />
                  </button>
                </div>
                <textarea
                  className={`${inputCls} resize-y`}
                  rows={2}
                  placeholder="Answer"
                  value={f.answer}
                  onChange={(e) => set("faqs", data.faqs.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)))}
                />
              </div>
            ))}
          </div>
        </Card>

        <Card title="Full disclaimer (bottom of page)">
          <textarea className={`${inputCls} resize-y`} rows={4} value={data.disclaimerLong} onChange={(e) => set("disclaimerLong", e.target.value)} />
        </Card>
      </div>

      <SaveBar
        saving={saving}
        dirty={dirty}
        onSave={handleSave}
        onReset={() => {
          if (window.confirm("Replace everything with the original default SEO content? (Not saved until you press Save)")) {
            setData(DEFAULT_HOMEPAGE_SEO);
            setKeywordsText(DEFAULT_HOMEPAGE_SEO.keywords.join(", "));
          }
        }}
      />
    </div>
  );
}

function ReorderButtons({ i, n, onMove }: { i: number; n: number; onMove: (dir: -1 | 1) => void }) {
  return (
    <>
      <button className="p-1.5 text-gray-400 hover:text-gray-700 disabled:opacity-30" disabled={i === 0} onClick={() => onMove(-1)} aria-label="Move up">
        <FiArrowUp />
      </button>
      <button className="p-1.5 text-gray-400 hover:text-gray-700 disabled:opacity-30" disabled={i === n - 1} onClick={() => onMove(1)} aria-label="Move down">
        <FiArrowDown />
      </button>
    </>
  );
}
