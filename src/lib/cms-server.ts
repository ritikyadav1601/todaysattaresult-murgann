// Server-only module (uses firebase-admin). Do not import from client components.
import { getAdminDb } from "./firebase-admin";
import {
  CMS_COLLECTION,
  CUSTOM_GAMES_COLLECTION,
  CUSTOM_RESULTS_COLLECTION,
  DEFAULT_HOMEPAGE_SEO,
  DEFAULT_KHAIWAL,
  type CustomGame,
  type CustomResultDay,
  type HomepageSeoConfig,
  type KhaiwalConfig,
} from "./cms-types";

// Server-side reads of admin-managed content. Every reader falls back to the
// built-in defaults, so the public site never breaks if Firestore is empty or
// Firebase Admin is not configured. Pages using these are ISR (revalidate=60)
// and are also revalidated on demand by /api/admin/revalidate after a save.

// ─── IST date helpers (server TZ on Vercel is UTC) ───

export function istDateString(offsetDays = 0, now: Date = new Date()): string {
  const d = new Date(now.getTime() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d); // en-CA → YYYY-MM-DD
}

// ─── CMS documents ───

async function readCmsDoc<T extends object>(id: string, fallback: T): Promise<T> {
  try {
    const snap = await getAdminDb().collection(CMS_COLLECTION).doc(id).get();
    if (!snap.exists) return fallback;
    return { ...fallback, ...(snap.data() as Partial<T>) };
  } catch (err) {
    console.error(`[cms] read ${id} failed:`, (err as Error).message);
    return fallback;
  }
}

export function getKhaiwalConfig(): Promise<KhaiwalConfig> {
  return readCmsDoc("khaiwal", DEFAULT_KHAIWAL);
}

export function getHomepageSeo(): Promise<HomepageSeoConfig> {
  return readCmsDoc("homepage_seo", DEFAULT_HOMEPAGE_SEO);
}

// ─── Admin-managed games ───

export async function getCustomGames(activeOnly = true): Promise<CustomGame[]> {
  try {
    const snap = await getAdminDb().collection(CUSTOM_GAMES_COLLECTION).get();
    const games = snap.docs.map((d) => ({ ...(d.data() as Omit<CustomGame, "id">), id: d.id }));
    return games
      .filter((g) => !activeOnly || g.isActive)
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  } catch (err) {
    console.error("[cms] read custom games failed:", (err as Error).message);
    return [];
  }
}

export async function getCustomGameBySlug(slug: string): Promise<CustomGame | null> {
  const games = await getCustomGames(true);
  return games.find((g) => g.slug === slug.toLowerCase()) ?? null;
}

export async function getCustomResultDays(dates: string[]): Promise<Record<string, Record<string, string>>> {
  const out: Record<string, Record<string, string>> = {};
  if (dates.length === 0) return out;
  try {
    const col = getAdminDb().collection(CUSTOM_RESULTS_COLLECTION);
    const snaps = await getAdminDb().getAll(...dates.map((d) => col.doc(d)));
    for (const s of snaps) {
      out[s.id] = s.exists ? ((s.data() as CustomResultDay).results ?? {}) : {};
    }
  } catch (err) {
    console.error("[cms] read custom results failed:", (err as Error).message);
  }
  return out;
}

/** All result docs in a month, keyed by YYYY-MM-DD. month is 1-12. */
export async function getCustomResultsForMonth(
  year: number,
  month: number
): Promise<Record<string, Record<string, string>>> {
  const mm = String(month).padStart(2, "0");
  const out: Record<string, Record<string, string>> = {};
  try {
    const snap = await getAdminDb()
      .collection(CUSTOM_RESULTS_COLLECTION)
      .where("date", ">=", `${year}-${mm}-01`)
      .where("date", "<=", `${year}-${mm}-31`)
      .get();
    for (const d of snap.docs) out[d.id] = (d.data() as CustomResultDay).results ?? {};
  } catch (err) {
    console.error("[cms] read month results failed:", (err as Error).message);
  }
  return out;
}

export interface CustomGameRow {
  game: CustomGame;
  yesterday: string;
  today: string;
}

/** Today / yesterday (IST) results for every active homepage game. */
export async function getCustomGameRows(): Promise<CustomGameRow[]> {
  const games = (await getCustomGames(true)).filter((g) => g.showOnHomepage !== false);
  if (games.length === 0) return [];
  const today = istDateString(0);
  const yesterday = istDateString(-1);
  const days = await getCustomResultDays([today, yesterday]);
  return games.map((game) => ({
    game,
    today: days[today]?.[game.id] ?? "",
    yesterday: days[yesterday]?.[game.id] ?? "",
  }));
}
