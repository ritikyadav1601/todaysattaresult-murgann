"use client";

import type { ReactNode } from "react";

// Small shared building blocks for admin pages.

export const inputCls =
  "w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none";

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 bg-emerald-600 text-white px-4 py-2.5 rounded-lg font-semibold text-sm hover:bg-emerald-700 transition-colors disabled:opacity-50";

export const btnSecondary =
  "inline-flex items-center justify-center gap-2 bg-white text-gray-700 border border-gray-300 px-3 py-2 rounded-lg font-medium text-sm hover:bg-gray-50 transition-colors disabled:opacity-50";

export const btnDanger =
  "inline-flex items-center justify-center gap-1 text-red-600 hover:bg-red-50 px-2 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-50";

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6 pt-10 md:pt-0">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  title,
  description,
  children,
  actions,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
      {(title || actions) && (
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            {title && <h2 className="text-lg font-bold text-gray-800">{title}</h2>}
            {description && <p className="text-xs text-gray-500 mt-0.5">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="block text-sm font-medium text-gray-700 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-gray-400 mt-1">{hint}</span>}
    </label>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2 text-sm text-gray-700"
      aria-pressed={checked}
    >
      <span
        className={`relative inline-block w-10 h-6 rounded-full transition-colors ${
          checked ? "bg-emerald-500" : "bg-gray-300"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
            checked ? "translate-x-4" : ""
          }`}
        />
      </span>
      {label}
    </button>
  );
}

export function CharCount({ value, max }: { value: string; max: number }) {
  const n = value.length;
  return (
    <span className={`text-xs ${n > max ? "text-red-500 font-semibold" : "text-gray-400"}`}>
      {n}/{max}
    </span>
  );
}

/** Sticky save bar shown at the bottom of long forms. */
export function SaveBar({
  saving,
  dirty,
  onSave,
  onReset,
}: {
  saving: boolean;
  dirty: boolean;
  onSave: () => void;
  onReset?: () => void;
}) {
  return (
    <div className="sticky bottom-0 -mx-4 md:-mx-6 mt-6 px-4 md:px-6 py-3 bg-white/95 backdrop-blur border-t border-gray-200 flex items-center justify-between gap-3 z-10">
      <span className="text-xs text-gray-500">
        {dirty ? "You have unsaved changes" : "All changes saved"}
      </span>
      <div className="flex gap-2">
        {onReset && (
          <button type="button" onClick={onReset} className={btnSecondary} disabled={saving}>
            Reset to defaults
          </button>
        )}
        <button type="button" onClick={onSave} className={btnPrimary} disabled={saving || !dirty}>
          {saving ? "Saving..." : "Save & Publish"}
        </button>
      </div>
    </div>
  );
}
