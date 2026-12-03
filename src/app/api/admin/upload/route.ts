import { NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { getApps } from "firebase-admin/app";
import { getStorage } from "firebase-admin/storage";
import { getAdminDb } from "@/lib/firebase-admin";
import { getAdminSession } from "@/lib/admin-auth";

// Image upload for banners / ads via the Admin SDK (no Firebase Auth needed).
// multipart/form-data: file=<image>, folder=banners|ads  →  { success, url }

const MAX_BYTES = 4 * 1024 * 1024; // Vercel request body limit is ~4.5 MB
const FOLDERS = new Set(["banners", "ads"]);
const TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export async function POST(req: NextRequest) {
  if (!(await getAdminSession())) {
    return Response.json({ success: false, error: "Not logged in" }, { status: 401 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const folder = String(form?.get("folder") || "");
  if (!(file instanceof File)) return Response.json({ success: false, error: "No file" }, { status: 400 });
  if (!FOLDERS.has(folder)) return Response.json({ success: false, error: "Invalid folder" }, { status: 400 });
  if (!TYPES.has(file.type)) return Response.json({ success: false, error: "Only JPG, PNG, WEBP or GIF images" }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ success: false, error: "Image must be under 4 MB" }, { status: 400 });

  try {
    getAdminDb(); // initialises the Admin app
    const bucketName = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
    const bucket = getStorage(getApps()[0]).bucket(bucketName);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "") || "image";
    const path = `${folder}/${Date.now()}_${safeName}`;
    const token = randomUUID();
    await bucket.file(path).save(Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
      metadata: { cacheControl: "public, max-age=31536000", metadata: { firebaseStorageDownloadTokens: token } },
    });
    const url = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
    return Response.json({ success: true, url });
  } catch (err) {
    console.error("[admin/upload]", (err as Error).message);
    return Response.json({ success: false, error: "Upload failed: " + (err as Error).message }, { status: 500 });
  }
}
