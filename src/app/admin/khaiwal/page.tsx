"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FiPlus, FiTrash2, FiArrowUp, FiArrowDown } from "react-icons/fi";
import { loadKhaiwal, revalidateSite, saveKhaiwal } from "@/lib/cms-client";
import { DEFAULT_KHAIWAL, normalizeTime, type KhaiwalConfig } from "@/lib/cms-types";
import { Card, Field, PageHeader, SaveBar, Toggle, btnDanger, btnSecondary, inputCls } from "@/components/admin/ui";

function move<T>(list: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export default function AdminKhaiwalPage() {
  const [data, setData] = useState<KhaiwalConfig>(DEFAULT_KHAIWAL);
  const [original, setOriginal] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadKhaiwal()
      .then((d) => {
        setData(d);
        setOriginal(JSON.stringify(d));
      })
      .catch(() => toast.error("Failed to load khaiwal chart"))
      .finally(() => setLoading(false));
  }, []);

  const dirty = JSON.stringify(data) !== original;
  const set = <K extends keyof KhaiwalConfig>(key: K, value: KhaiwalConfig[K]) =>
    setData((d) => ({ ...d, [key]: value }));

  async function handleSave() {
    const schedule = data.schedule
      .map((r) => ({ name: r.name.trim(), time: normalizeTime(r.time) ?? r.time.trim() }))
      .filter((r) => r.name);
    const badTime = schedule.find((r) => !normalizeTime(r.time));
    if (badTime) return toast.error(`Time for "${badTime.name}" must look like 06:00 PM`);
    const digits = (s: string) => s.replace(/[^0-9]/g, "");
    if (data.enabled && digits(data.phone).length < 10) return toast.error("Enter a valid phone number with country code");

    const clean: KhaiwalConfig = {
      ...data,
      phone: digits(data.phone),
      whatsappNumber: digits(data.whatsappNumber) || digits(data.phone),
      schedule,
      rates: data.rates.filter((r) => r.label.trim() || r.value.trim()),
    };
    setSaving(true);
    try {
      await saveKhaiwal(clean);
      await revalidateSite();
      setData(clean);
      setOriginal(JSON.stringify(clean));
      toast.success("Khaiwal chart published");
    } catch {
      toast.error("Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-sm text-gray-500 pt-10 md:pt-0">Loading...</p>;

  return (
    <div>
      <PageHeader
        title="Khaiwal Chart"
        subtitle="Controls the khaiwal card on the homepage: name, contact number, game time chart, rates and the floating WhatsApp button."
        actions={<Toggle checked={data.enabled} onChange={(v) => set("enabled", v)} label={data.enabled ? "Card visible" : "Card hidden"} />}
      />

      <div className="grid xl:grid-cols-[1fr_380px] gap-6 items-start">
        <div className="space-y-6">
          <Card title="Contact details">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Khaiwal name">
                <input className={inputCls} value={data.name} onChange={(e) => set("name", e.target.value)} />
              </Field>
              <Field label="Badge text">
                <input className={inputCls} value={data.badgeText} onChange={(e) => set("badgeText", e.target.value)} />
              </Field>
              <Field label="Phone number" hint="With country code, e.g. 919876543210">
                <input className={inputCls} value={data.phone} onChange={(e) => set("phone", e.target.value)} inputMode="tel" />
              </Field>
              <Field label="WhatsApp number" hint="Leave empty to use the phone number">
                <input className={inputCls} value={data.whatsappNumber} onChange={(e) => set("whatsappNumber", e.target.value)} inputMode="tel" />
              </Field>
              <Field label="WhatsApp pre-filled message" className="sm:col-span-2">
                <input className={inputCls} value={data.whatsappMessage} onChange={(e) => set("whatsappMessage", e.target.value)} />
              </Field>
            </div>
          </Card>

          <Card
            title={`Game time chart (${data.schedule.length})`}
            description="The list of games and times shown inside the card. Hindi names are fine."
            actions={
              <button className={btnSecondary} onClick={() => set("schedule", [...data.schedule, { name: "", time: "" }])}>
                <FiPlus /> Add row
              </button>
            }
          >
            <div className="space-y-2">
              {data.schedule.map((row, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-6 text-xs text-gray-400 text-right">{i + 1}</span>
                  <input
                    className={inputCls}
                    placeholder="Game name"
                    value={row.name}
                    onChange={(e) => set("schedule", data.schedule.map((r, j) => (j === i ? { ...r, name: e.target.value } : r)))}
                  />
                  <input
                    className={`${inputCls} w-32 font-mono`}
                    placeholder="06:00 PM"
                    value={row.time}
                    onChange={(e) => set("schedule", data.schedule.map((r, j) => (j === i ? { ...r, time: e.target.value } : r)))}
                    onBlur={() =>
                      set("schedule", data.schedule.map((r, j) => (j === i ? { ...r, time: normalizeTime(r.time) ?? r.time } : r)))
                    }
                  />
                  <button className="p-1.5 text-gray-400 hover:text-gray-700 disabled:opacity-30" disabled={i === 0} onClick={() => set("schedule", move(data.schedule, i, -1))} aria-label="Move up">
                    <FiArrowUp />
                  </button>
                  <button className="p-1.5 text-gray-400 hover:text-gray-700 disabled:opacity-30" disabled={i === data.schedule.length - 1} onClick={() => set("schedule", move(data.schedule, i, 1))} aria-label="Move down">
                    <FiArrowDown />
                  </button>
                  <button className={btnDanger} onClick={() => set("schedule", data.schedule.filter((_, j) => j !== i))} aria-label="Remove row">
                    <FiTrash2 />
                  </button>
                </div>
              ))}
            </div>
          </Card>

          <Card
            title="Rates"
            actions={
              <button className={btnSecondary} onClick={() => set("rates", [...data.rates, { label: "", value: "" }])}>
                <FiPlus /> Add rate
              </button>
            }
          >
            <div className="space-y-2">
              {data.rates.map((r, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    className={inputCls}
                    placeholder="Label (e.g. Jodi Rate)"
                    value={r.label}
                    onChange={(e) => set("rates", data.rates.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                  />
                  <input
                    className={`${inputCls} w-40`}
                    placeholder="10-960"
                    value={r.value}
                    onChange={(e) => set("rates", data.rates.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))}
                  />
                  <button className={btnDanger} onClick={() => set("rates", data.rates.filter((_, j) => j !== i))} aria-label="Remove rate">
                    <FiTrash2 />
                  </button>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Text & buttons">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Section heading">
                <input className={inputCls} value={data.sectionTitle} onChange={(e) => set("sectionTitle", e.target.value)} />
              </Field>
              <Field label="Section sub-heading">
                <input className={inputCls} value={data.sectionSubtitle} onChange={(e) => set("sectionSubtitle", e.target.value)} />
              </Field>
              <Field label="Payment methods line">
                <input className={inputCls} value={data.paymentText} onChange={(e) => set("paymentText", e.target.value)} />
              </Field>
              <Field label="Payment note (red line)">
                <input className={inputCls} value={data.paymentNote} onChange={(e) => set("paymentNote", e.target.value)} />
              </Field>
              <Field label="Text above WhatsApp button" className="sm:col-span-2">
                <input className={inputCls} value={data.ctaText} onChange={(e) => set("ctaText", e.target.value)} />
              </Field>
            </div>
            <div className="mt-4 pt-4 border-t space-y-3">
              <Toggle
                checked={data.showFloatingWhatsapp}
                onChange={(v) => set("showFloatingWhatsapp", v)}
                label="Show floating WhatsApp button on homepage"
              />
              <Field label="Floating button text">
                <input className={inputCls} value={data.floatingButtonText} onChange={(e) => set("floatingButtonText", e.target.value)} />
              </Field>
            </div>
          </Card>
        </div>

        <div className="xl:sticky xl:top-4">
          <p className="text-xs font-semibold uppercase text-gray-400 mb-2">Live preview</p>
          <Preview data={data} />
        </div>
      </div>

      <SaveBar
        saving={saving}
        dirty={dirty}
        onSave={handleSave}
        onReset={() => {
          if (window.confirm("Replace everything with the original default content? (Not saved until you press Save)")) setData(DEFAULT_KHAIWAL);
        }}
      />
    </div>
  );
}

function Preview({ data }: { data: KhaiwalConfig }) {
  return (
    <div className={`rounded-2xl border-2 border-dashed border-[#e63946] bg-gradient-to-b from-[#FFD93B] via-[#FCE684] to-[#FEF9E7] px-4 py-5 text-center shadow ${data.enabled ? "" : "opacity-40"}`}>
      <p className="text-[#1a1a2e] font-extrabold text-sm">⭐ {data.badgeText} ⭐</p>
      <p className="text-[#1a1a2e] font-extrabold text-2xl mt-1">{data.name}</p>
      <div className="mt-3 bg-[#FFFBEA] rounded-xl border border-[#EBD98A] px-3 py-1 text-left">
        {data.schedule.map((g, i) => (
          <div key={i} className={`flex items-center gap-2 py-1.5 text-sm ${i !== data.schedule.length - 1 ? "border-b border-dashed border-[#E0CF8A]" : ""}`}>
            <span>⏰</span>
            <span className="font-bold text-[#1a1a2e] truncate">{g.name || "—"}</span>
            <span className="flex-1" />
            <span className="font-extrabold text-[#1a1a2e]">{g.time}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {data.rates.map((r, i) => (
          <div key={i} className="bg-white rounded-lg border-2 border-[#E0B43A] px-2 py-1.5">
            <p className="text-gray-500 font-bold text-[10px] uppercase">{r.label}</p>
            <p className="text-[#1e40af] font-extrabold text-lg">{r.value}</p>
          </div>
        ))}
      </div>
      <p className="text-[#1a1a2e] font-extrabold text-xs uppercase mt-3">{data.paymentText}</p>
      <p className="text-[#e63946] font-bold text-[11px] mt-1">{data.paymentNote}</p>
      <p className="text-[#1e40af] font-extrabold text-xl underline mt-3 break-all">+{data.phone.replace(/[^0-9]/g, "")}</p>
      <p className="text-[#1a1a2e] font-bold text-xs mt-2">{data.ctaText}</p>
      <span className="inline-block mt-3 bg-[#25D366] text-white font-extrabold text-sm px-5 py-2 rounded-full">WhatsApp</span>
    </div>
  );
}
