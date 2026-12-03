"use client";

import { adminCall, revalidateSite } from "./admin-api";
import {
  DEFAULT_HOMEPAGE_SEO,
  DEFAULT_KHAIWAL,
  type CustomGame,
  type HomepageSeoConfig,
  type KhaiwalConfig,
} from "./cms-types";

// Admin-panel reads/writes for games, results, khaiwal chart and homepage SEO.
// All calls go through /api/admin/db (server, Firebase Admin SDK).
// After every write call revalidateSite() so public pages update immediately.

export { revalidateSite };

// ─── CMS docs ───

async function readCms<T extends object>(id: string, fallback: T): Promise<T> {
  const data = await adminCall<Partial<T> | null>("cms.get", { id });
  return data ? { ...fallback, ...data } : fallback;
}

async function writeCms<T extends object>(id: string, data: T) {
  await adminCall("cms.set", { id, data });
}

export const loadKhaiwal = () => readCms<KhaiwalConfig>("khaiwal", DEFAULT_KHAIWAL);
export const saveKhaiwal = (data: KhaiwalConfig) => writeCms("khaiwal", data);

export const loadHomepageSeo = () => readCms<HomepageSeoConfig>("homepage_seo", DEFAULT_HOMEPAGE_SEO);
export const saveHomepageSeo = (data: HomepageSeoConfig) => writeCms("homepage_seo", data);

// ─── Games ───

export async function loadGames(): Promise<CustomGame[]> {
  const games = await adminCall<CustomGame[]>("games.list");
  return games.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
}

export const saveGame = (game: Omit<CustomGame, "id"> & { id?: string }) => adminCall<string>("games.save", { game });

export const deleteGame = (id: string) => adminCall<boolean>("games.delete", { id });

// ─── Results ───

export const loadResultDay = (date: string) => adminCall<Record<string, string>>("results.day", { date });

/** Set results for one date. "" removes that game's result. Only listed games are touched. */
export const saveResultDay = (date: string, values: Record<string, string>) =>
  adminCall<boolean>("results.saveDay", { date, values });

/** Month view: YYYY-MM-DD → results. month is 1-12. */
export const loadResultMonth = (year: number, month: number) =>
  adminCall<Record<string, Record<string, string>>>("results.month", { year, month });

/**
 * Save one game's results for a month. Only days that changed versus
 * `existing` are sent. `values` maps YYYY-MM-DD → "NN" or "" (remove).
 */
export async function saveGameMonth(
  gameId: string,
  values: Record<string, string>,
  existing: Record<string, Record<string, string>>
): Promise<number> {
  const changed: Record<string, string> = {};
  for (const [d, v] of Object.entries(values)) {
    if ((existing[d]?.[gameId] ?? "") !== v) changed[d] = v;
  }
  if (Object.keys(changed).length === 0) return 0;
  return adminCall<number>("results.saveGameMonth", { gameId, values: changed });
}
