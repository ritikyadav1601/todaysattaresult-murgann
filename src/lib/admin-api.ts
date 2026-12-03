"use client";

// Browser-side helpers for the admin panel. Everything goes through the
// server (/api/admin/*), which checks the admin session cookie and uses the
// Firebase Admin SDK — no Firebase Authentication or Firestore rules needed.

import type {
  Advertisement,
  Banner,
  ContactMessage,
  NotificationRecord,
  SiteConfig,
} from "@/types";

export class AdminApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function call<T>(action: string, args: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch("/api/admin/db", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ action, ...args }),
  });
  const json = await res.json().catch(() => ({}));
  if (res.status === 401 && typeof window !== "undefined" && !window.location.pathname.startsWith("/admin/login")) {
    window.location.href = "/admin/login";
  }
  if (!res.ok || !json.success) throw new AdminApiError(json.error || `Request failed (${res.status})`, res.status);
  return json.data as T;
}

// ─── Session ───

export interface AdminUser {
  uid: string;
  email: string;
  displayName: string;
  role: "super_admin";
}

export async function fetchMe(): Promise<AdminUser | null> {
  const res = await fetch("/api/admin/auth", { credentials: "same-origin", cache: "no-store" });
  if (!res.ok) return null;
  const json = await res.json().catch(() => null);
  return json?.admin ?? null;
}

export async function login(email: string, password: string): Promise<AdminUser> {
  const res = await fetch("/api/admin/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ email, password }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.error || "Login failed");
  return json.admin;
}

export async function logout() {
  await fetch("/api/admin/auth", { method: "DELETE", credentials: "same-origin" });
}

// ─── Revalidation ───

export async function revalidateSite(): Promise<boolean> {
  try {
    const res = await fetch("/api/admin/revalidate", { method: "POST", credentials: "same-origin" });
    return res.ok;
  } catch {
    return false;
  }
}

// ─── Image upload ───

export async function uploadImage(file: File, folder: "banners" | "ads"): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  form.append("folder", folder);
  const res = await fetch("/api/admin/upload", { method: "POST", body: form, credentials: "same-origin" });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.error || "Upload failed");
  return json.url as string;
}

// ─── Generic actions (used by cms-client.ts) ───

export const adminCall = call;

// ─── Banners ───

export const getAllBanners = () => call<(Banner & { id: string })[]>("banners.list");
export const saveBanner = (item: Omit<Banner, "createdAt">) => call<string>("banners.save", { item });
export const deleteBanner = (id: string) => call<boolean>("banners.delete", { id });

// ─── Advertisements ───

export const getAllAds = () => call<(Advertisement & { id: string })[]>("ads.list");
export const saveAd = (item: Omit<Advertisement, "createdAt">) => call<string>("ads.save", { item });
export const deleteAd = (id: string) => call<boolean>("ads.delete", { id });

// ─── Site config ───

export const getSiteConfig = () => call<SiteConfig | null>("siteConfig.get");
export const updateSiteConfig = (data: Partial<SiteConfig>) => call<boolean>("siteConfig.set", { data });

// ─── Contact messages ───

export const getContactMessages = () => call<(ContactMessage & { id: string })[]>("contacts.list");
export const markMessageRead = (id: string) => call<boolean>("contacts.markRead", { id });

// ─── Notifications ───

export const getNotifications = () => call<(NotificationRecord & { id: string })[]>("notifications.list");
export const saveNotification = (item: Omit<NotificationRecord, "sentAt">) =>
  call<boolean>("notifications.save", { item });
