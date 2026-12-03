// Set (or change) the admin panel login. No Firebase Authentication needed.
//
// Usage (from the project folder):
//   node scripts/set-admin-password.mjs admin@todaysatta.com
//
// It asks for the password (hidden), then writes these to .env:
//   ADMIN_EMAIL, ADMIN_PASSWORD_HASH, ADMIN_SESSION_SECRET (kept if already set)
// and prints them so you can paste the same values into Vercel.
// The real password is never stored — only a scrypt hash.

import { randomBytes, scryptSync } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import readline from "node:readline";

const email = (process.argv[2] || "").trim().toLowerCase();
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error("Usage: node scripts/set-admin-password.mjs you@example.com");
  process.exit(1);
}

// One readline interface, read line by line (works for typed and piped input).
// Typed characters are echoed as "*".
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
rl._writeToOutput = (s) => rl.output.write(s.includes("\n") || s.includes("\r") ? "" : "*".repeat(s.length ? 1 : 0));
const lines = rl[Symbol.asyncIterator]();
async function askHidden(question) {
  process.stdout.write(question);
  const { value } = await lines.next();
  process.stdout.write("\n");
  return (value ?? "").replace(/\r$/, "");
}

const password = await askHidden("New admin password (min 8 characters): ");
if (password.length < 8) {
  console.error("\nPassword must be at least 8 characters.");
  process.exit(1);
}
if ((await askHidden("Type it again: ")) !== password) {
  console.error("Passwords do not match.");
  process.exit(1);
}
rl.close();

// Must match verifyPassword() in src/lib/admin-auth.ts
const N = 16384;
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64, { N, r: 8, p: 1 });
const passwordHash = `scrypt:${N}:${salt.toString("hex")}:${hash.toString("hex")}`;

const envPath = ".env";
let env = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";

const existingSecret = env.match(/^ADMIN_SESSION_SECRET=(.+)$/m)?.[1]?.trim();
const sessionSecret = existingSecret && existingSecret.length >= 32 ? existingSecret : randomBytes(32).toString("hex");

function upsert(key, value) {
  const line = `${key}=${value}`;
  const re = new RegExp(`^${key}=.*$`, "m");
  if (re.test(env)) env = env.replace(re, line);
  else env = env.replace(/\n*$/, "\n") + line + "\n";
}

upsert("ADMIN_EMAIL", email);
upsert("ADMIN_PASSWORD_HASH", passwordHash);
upsert("ADMIN_SESSION_SECRET", sessionSecret);
writeFileSync(envPath, env);

console.log("\nSaved to .env. Restart `npm run dev` to use it locally.");
console.log("\nAdd these 3 variables in Vercel → Settings → Environment Variables, then redeploy:\n");
console.log(`ADMIN_EMAIL=${email}`);
console.log(`ADMIN_PASSWORD_HASH=${passwordHash}`);
console.log(`ADMIN_SESSION_SECRET=${sessionSecret}`);
console.log(`\nLogin: /admin/login  →  ID: ${email}  ·  Password: the one you just typed`);
