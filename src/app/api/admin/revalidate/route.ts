import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";

// Called by the admin panel after any save so public pages show the change on
// the next visit instead of waiting for the 60s ISR window.
// Auth: admin session cookie.

const ALLOWED_PATHS: { path: string; type?: "page" | "layout" }[] = [
  { path: "/" },
  { path: "/[gameSlug]", type: "page" },
  { path: "/chart/[gameCode]", type: "layout" },
  { path: "/charts" },
  { path: "/sitemap.xml" },
];

export async function POST() {
  if (!(await getAdminSession())) {
    return Response.json({ success: false, error: "Not logged in" }, { status: 401 });
  }

  for (const p of ALLOWED_PATHS) {
    if (p.type) revalidatePath(p.path, p.type);
    else revalidatePath(p.path);
  }

  return Response.json({ success: true, revalidated: ALLOWED_PATHS.map((p) => p.path) });
}
