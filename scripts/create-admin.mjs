// Create (or repair) an admin login for the /admin panel.
//
// Usage (from the project folder):
//   node --env-file=.env scripts/create-admin.mjs you@example.com
//
// It asks for the password (hidden while typing), then:
//   1. creates the Firebase Auth user, or updates the password if the email exists
//   2. writes admins/{uid} with role "super_admin" and isActive true
//
// Needs NEXT_PUBLIC_FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and
// FIREBASE_PRIVATE_KEY in .env (the same ones Vercel uses).

import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import readline from "node:readline";

const email = (process.argv[2] || "").trim().toLowerCase();
const displayName = (process.argv[3] || email.split("@")[0] || "Admin").trim();

if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error("Usage: node --env-file=.env scripts/create-admin.mjs you@example.com [Display Name]");
  process.exit(1);
}

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
if (!projectId || !clientEmail || !privateKey) {
  console.error("Missing Firebase Admin keys in .env (NEXT_PUBLIC_FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY).");
  process.exit(1);
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => {
      if (s.startsWith(question)) rl.output.write(s);
      else rl.output.write("*".repeat(s.length ? 1 : 0));
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

const password = await askHidden("Password (min 8 characters): ");
if (password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}
const confirm = await askHidden("Type it again: ");
if (confirm !== password) {
  console.error("Passwords do not match.");
  process.exit(1);
}

initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
const auth = getAuth();
const db = getFirestore();

let user;
try {
  user = await auth.getUserByEmail(email);
  user = await auth.updateUser(user.uid, { password, disabled: false });
  console.log(`Existing user found — password updated (${user.uid}).`);
} catch (err) {
  if (err?.code !== "auth/user-not-found") throw err;
  user = await auth.createUser({ email, password, displayName, emailVerified: true });
  console.log(`New user created (${user.uid}).`);
}

await db.collection("admins").doc(user.uid).set(
  {
    uid: user.uid,
    email,
    displayName,
    role: "super_admin",
    permissions: [],
    isActive: true,
    createdAt: FieldValue.serverTimestamp(),
  },
  { merge: true }
);

console.log(`\nDone. Log in at https://www.todaysattaresults.com/admin/login`);
console.log(`  ID: ${email}`);
console.log(`  Password: the one you just typed`);
process.exit(0);
