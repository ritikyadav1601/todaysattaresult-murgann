// Turn on Firebase Authentication → Email/Password sign-in from the command line,
// using the service-account key in .env (no Firebase Console access needed).
//
// Usage (from the project folder):
//   node --env-file=.env scripts/enable-email-auth.mjs
//
// It only changes one setting: signIn.email.enabled = true (password login,
// not email-link). It does NOT upgrade the project to Identity Platform.

import { cert } from "firebase-admin/app";

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
if (!projectId || !clientEmail || !privateKey) {
  console.error("Missing Firebase Admin keys in .env (NEXT_PUBLIC_FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY).");
  process.exit(1);
}

const { access_token: token } = await cert({ projectId, clientEmail, privateKey }).getAccessToken();
const base = `https://identitytoolkit.googleapis.com/admin/v2/projects/${projectId}/config`;
const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

async function call(method, url, body) {
  const res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { ok: res.ok, status: res.status, json };
}

function explain(r) {
  const msg = r.json?.error?.message || r.json?.raw || JSON.stringify(r.json);
  console.error(`\nFailed (HTTP ${r.status}): ${msg}\n`);
  if (/CONFIGURATION_NOT_FOUND/i.test(msg)) {
    console.error("Firebase Authentication has never been started on this project.");
    console.error("Only the project owner can do that once: Console → Authentication → Get started.");
  } else if (r.status === 403 && /has not been used|disabled/i.test(msg)) {
    console.error("The Identity Toolkit API is switched off for this project.");
    console.error("The owner must enable it once (the link is in the message above), or click Authentication → Get started.");
  } else if (r.status === 403) {
    console.error("This service-account key is not allowed to change login settings.");
    console.error("Ask the project owner to enable Email/Password in Console → Authentication → Sign-in method.");
  }
  process.exit(1);
}

console.log(`Project: ${projectId}`);

// 1. Read current config
const current = await call("GET", base);
if (!current.ok) explain(current);

const email = current.json?.signIn?.email ?? {};
if (email.enabled && email.passwordRequired !== false) {
  console.log("Email/Password sign-in is already ON. Nothing to change.");
  process.exit(0);
}

// 2. Enable Email/Password
const updated = await call("PATCH", `${base}?updateMask=signIn.email.enabled,signIn.email.passwordRequired`, {
  signIn: { email: { enabled: true, passwordRequired: true } },
});
if (!updated.ok) explain(updated);

console.log("Email/Password sign-in is now ON.");
console.log("\nNext: node --env-file=.env scripts/create-admin.mjs admin@todaysatta.com \"Admin\"");
