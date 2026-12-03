import { NextRequest } from "next/server";
import { FieldValue, Timestamp, type DocumentData } from "firebase-admin/firestore";
import { getAdminDb } from "@/lib/firebase-admin";
import { getAdminSession } from "@/lib/admin-auth";
import {
  CMS_COLLECTION,
  CUSTOM_GAMES_COLLECTION,
  CUSTOM_RESULTS_COLLECTION,
} from "@/lib/cms-types";

// Every admin-panel read/write goes through here, using the Firebase Admin SDK
// (service-account key). Requires a valid admin session cookie.
// Body: { action: string, ...args }

const ID_RE = /^[A-Za-z0-9_-]{1,128}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const RESULT_RE = /^(\d{2})?$/;
const CMS_IDS = new Set(["khaiwal", "homepage_seo"]);

class BadRequest extends Error {}

function id(v: unknown, what = "id"): string {
  const s = String(v ?? "");
  if (!ID_RE.test(s)) throw new BadRequest(`Invalid ${what}`);
  return s;
}

function date(v: unknown): string {
  const s = String(v ?? "");
  if (!DATE_RE.test(s)) throw new BadRequest("Invalid date");
  return s;
}

function obj(v: unknown, what = "data"): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new BadRequest(`Invalid ${what}`);
  return v as Record<string, unknown>;
}

/** Client Timestamps arrive as {seconds, nanoseconds}; store them as real Timestamps. Drop undefined. */
function toFirestore(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(toFirestore);
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    const keys = Object.keys(o);
    if (keys.length === 2 && typeof o.seconds === "number" && typeof o.nanoseconds === "number") {
      return new Timestamp(o.seconds, o.nanoseconds);
    }
    const out: Record<string, unknown> = {};
    for (const k of keys) if (o[k] !== undefined) out[k] = toFirestore(o[k]);
    return out;
  }
  return v;
}

/** Firestore Timestamps go back out as {seconds, nanoseconds} like the client SDK. */
function fromFirestore(v: unknown): unknown {
  if (v instanceof Timestamp) return { seconds: v.seconds, nanoseconds: v.nanoseconds };
  if (Array.isArray(v)) return v.map(fromFirestore);
  if (v && typeof v === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) out[k] = fromFirestore(x);
    return out;
  }
  return v;
}

function docs(snap: FirebaseFirestore.QuerySnapshot<DocumentData>) {
  return snap.docs.map((d) => fromFirestore({ ...d.data(), id: d.id }));
}

function strip(data: Record<string, unknown>) {
  const rest = { ...data };
  delete rest.id;
  return rest;
}

async function handle(action: string, a: Record<string, unknown>): Promise<unknown> {
  const db = getAdminDb();

  switch (action) {
    // ── CMS docs (khaiwal, homepage_seo) ──
    case "cms.get": {
      const docId = id(a.id);
      if (!CMS_IDS.has(docId)) throw new BadRequest("Unknown document");
      const snap = await db.collection(CMS_COLLECTION).doc(docId).get();
      return snap.exists ? fromFirestore(snap.data()) : null;
    }
    case "cms.set": {
      const docId = id(a.id);
      if (!CMS_IDS.has(docId)) throw new BadRequest("Unknown document");
      await db.collection(CMS_COLLECTION).doc(docId).set({ ...(toFirestore(obj(a.data)) as object), updatedAt: Date.now() });
      return true;
    }

    // ── Games ──
    case "games.list":
      return docs(await db.collection(CUSTOM_GAMES_COLLECTION).get());
    case "games.save": {
      const g = obj(a.game, "game");
      const data = toFirestore(strip(g)) as Record<string, unknown>;
      if (g.id) {
        await db.collection(CUSTOM_GAMES_COLLECTION).doc(id(g.id)).update(data);
        return g.id;
      }
      const ref = await db.collection(CUSTOM_GAMES_COLLECTION).add({ ...data, createdAt: Date.now() });
      return ref.id;
    }
    case "games.delete":
      await db.collection(CUSTOM_GAMES_COLLECTION).doc(id(a.id)).delete();
      return true;

    // ── Results ──
    case "results.day": {
      const snap = await db.collection(CUSTOM_RESULTS_COLLECTION).doc(date(a.date)).get();
      return snap.exists ? (snap.data()?.results ?? {}) : {};
    }
    case "results.saveDay": {
      const d = date(a.date);
      const values = obj(a.values, "values");
      const ref = db.collection(CUSTOM_RESULTS_COLLECTION).doc(d);
      const snap = await ref.get();
      const set: Record<string, string> = {};
      const remove: string[] = [];
      for (const [gid, v] of Object.entries(values)) {
        id(gid, "game id");
        const s = String(v ?? "");
        if (!RESULT_RE.test(s)) throw new BadRequest("Result must be 2 digits");
        if (s) set[gid] = s;
        else remove.push(gid);
      }
      if (!snap.exists) {
        if (Object.keys(set).length) await ref.set({ date: d, results: set, updatedAt: Date.now() });
        return true;
      }
      const patch: Record<string, unknown> = { date: d, updatedAt: Date.now() };
      for (const [gid, v] of Object.entries(set)) patch[`results.${gid}`] = v;
      for (const gid of remove) patch[`results.${gid}`] = FieldValue.delete();
      await ref.update(patch);
      return true;
    }
    case "results.month": {
      const y = Number(a.year);
      const m = Number(a.month);
      if (!Number.isInteger(y) || !Number.isInteger(m) || m < 1 || m > 12) throw new BadRequest("Invalid month");
      const mm = String(m).padStart(2, "0");
      const snap = await db
        .collection(CUSTOM_RESULTS_COLLECTION)
        .where("date", ">=", `${y}-${mm}-01`)
        .where("date", "<=", `${y}-${mm}-31`)
        .get();
      const out: Record<string, Record<string, string>> = {};
      for (const doc of snap.docs) out[doc.id] = doc.data().results ?? {};
      return out;
    }
    case "results.saveGameMonth": {
      const gid = id(a.gameId, "game id");
      const values = obj(a.values, "values");
      const batch = db.batch();
      let ops = 0;
      for (const [d, v] of Object.entries(values)) {
        date(d);
        const s = String(v ?? "");
        if (!RESULT_RE.test(s)) throw new BadRequest(`${d}: result must be 2 digits`);
        const ref = db.collection(CUSTOM_RESULTS_COLLECTION).doc(d);
        if (s) {
          batch.set(ref, { date: d, results: { [gid]: s }, updatedAt: Date.now() }, { merge: true });
        } else {
          batch.set(ref, { date: d, results: { [gid]: FieldValue.delete() }, updatedAt: Date.now() }, { merge: true });
        }
        ops++;
      }
      if (ops) await batch.commit();
      return ops;
    }

    // ── Banners / Ads ──
    case "banners.list":
      return docs(await db.collection("banners").orderBy("displayOrder", "asc").get());
    case "ads.list":
      return docs(await db.collection("advertisements").get());
    case "banners.save":
    case "ads.save": {
      const col = action === "banners.save" ? "banners" : "advertisements";
      const item = obj(a.item, "item");
      const data = toFirestore(strip(item)) as Record<string, unknown>;
      if (item.id) {
        delete data.createdAt;
        await db.collection(col).doc(id(item.id)).update(data);
        return item.id;
      }
      const ref = await db.collection(col).add({ ...data, createdAt: FieldValue.serverTimestamp() });
      return ref.id;
    }
    case "banners.delete":
      await db.collection("banners").doc(id(a.id)).delete();
      return true;
    case "ads.delete":
      await db.collection("advertisements").doc(id(a.id)).delete();
      return true;

    // ── Site config ──
    case "siteConfig.get": {
      const snap = await db.collection("site_config").doc("main").get();
      return snap.exists ? fromFirestore(snap.data()) : null;
    }
    case "siteConfig.set":
      await db
        .collection("site_config")
        .doc("main")
        .set({ ...(toFirestore(obj(a.data)) as object), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      return true;

    // ── Contact messages ──
    case "contacts.list":
      return docs(await db.collection("contact_messages").orderBy("createdAt", "desc").limit(50).get());
    case "contacts.markRead":
      await db.collection("contact_messages").doc(id(a.id)).update({ isRead: true });
      return true;

    // ── Notifications ──
    case "notifications.list":
      return docs(await db.collection("notifications").orderBy("sentAt", "desc").limit(50).get());
    case "notifications.save":
      await db
        .collection("notifications")
        .add({ ...(toFirestore(obj(a.item, "item")) as object), sentAt: FieldValue.serverTimestamp() });
      return true;

    default:
      throw new BadRequest("Unknown action");
  }
}

export async function POST(req: NextRequest) {
  if (!(await getAdminSession())) {
    return Response.json({ success: false, error: "Not logged in" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = obj(await req.json(), "body");
  } catch {
    return Response.json({ success: false, error: "Bad request" }, { status: 400 });
  }

  try {
    const data = await handle(String(body.action || ""), body);
    return Response.json({ success: true, data });
  } catch (err) {
    if (err instanceof BadRequest) {
      return Response.json({ success: false, error: err.message }, { status: 400 });
    }
    console.error("[admin/db]", body.action, (err as Error).message);
    return Response.json({ success: false, error: "Database error: " + (err as Error).message }, { status: 500 });
  }
}
