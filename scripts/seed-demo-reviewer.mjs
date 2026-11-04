/**
 * Creates (or refreshes) the demo reviewer account for Apple App Review.
 *
 * Idempotent: re-running finds the existing account by its coach_notes tag,
 * resets its password, and replaces its sample rows instead of duplicating
 * the account. Safe to run repeatedly.
 *
 * Credentials are never hard-coded and never printed — they're read from
 * DEMO_REVIEWER_EMAIL / DEMO_REVIEWER_PASSWORD env vars if set, otherwise a
 * fresh password is generated, and either way the pair is written to a
 * gitignored local file (see docs/APP-REVIEW-DEMO-ACCOUNT.md for how to
 * hand it to App Review).
 *
 * This writes to whatever Supabase project your .env.local points at.
 * Pointing .env.local at production is intentional for this script — App
 * Review signs into the live app — but check which project it is before running.
 *
 * Usage:
 *   node scripts/seed-demo-reviewer.mjs
 *   DEMO_REVIEWER_EMAIL=... DEMO_REVIEWER_PASSWORD=... node scripts/seed-demo-reviewer.mjs
 */

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  DEMO_REVIEWER_TAG,
  DEFAULT_DEMO_REVIEWER_EMAIL,
  generatePassword,
  buildDemoReviewerProfile,
  buildSampleTrainingEntries,
  buildSampleJournalEntries,
  buildSampleCheckin,
} from "./seed-demo-reviewer.lib.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));

let envFile = "";
try {
  envFile = readFileSync(join(__dirname, "..", ".env.local"), "utf8");
} catch {
  console.error("No .env.local found — this script needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}
const env = {};
for (const line of envFile.split("\n")) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
  if (m) env[m[1]] = m[2].replace(/^"|"$/g, "");
}

const SUPABASE_URL = env.SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local");
  process.exit(1);
}

const headers = {
  "Content-Type": "application/json",
  apikey: SERVICE_KEY,
  Authorization: `Bearer ${SERVICE_KEY}`,
};

const EMAIL = process.env.DEMO_REVIEWER_EMAIL ?? DEFAULT_DEMO_REVIEWER_EMAIL;
const PASSWORD = process.env.DEMO_REVIEWER_PASSWORD ?? generatePassword();

async function findExisting() {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/profiles?select=id&coach_notes=eq.${DEMO_REVIEWER_TAG}`,
    { headers },
  );
  if (!res.ok) throw new Error(`lookup failed: ${res.status} ${await res.text()}`);
  const rows = await res.json();
  return rows[0]?.id ?? null;
}

async function createAuthUser() {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers,
    body: JSON.stringify({ email: EMAIL, password: PASSWORD, email_confirm: true }),
  });
  if (!res.ok) throw new Error(`create auth user failed: ${res.status} ${await res.text()}`);
  const user = await res.json();
  return user.id;
}

async function resetPassword(userId) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ password: PASSWORD, email: EMAIL }),
  });
  if (!res.ok) throw new Error(`password reset failed: ${res.status} ${await res.text()}`);
}

async function upsertProfile(userId, isNew) {
  const profile = buildDemoReviewerProfile();
  if (isNew) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
      method: "POST",
      headers: { ...headers, Prefer: "return=representation" },
      body: JSON.stringify({ id: userId, ...profile }),
    });
    if (!res.ok) throw new Error(`profile insert failed: ${res.status} ${await res.text()}`);
  } else {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${userId}`, {
      method: "PATCH",
      headers: { ...headers, Prefer: "return=representation" },
      body: JSON.stringify(profile),
    });
    if (!res.ok) throw new Error(`profile update failed: ${res.status} ${await res.text()}`);
  }
}

async function refreshSampleData(userId) {
  // Wipe then reinsert so re-runs don't accumulate duplicate rows.
  for (const table of ["training_entries", "journal_entries", "weekly_checkins"]) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?user_id=eq.${userId}`, {
      method: "DELETE",
      headers: { ...headers, Prefer: "return=minimal" },
    });
    if (!res.ok) throw new Error(`wipe ${table} failed: ${res.status} ${await res.text()}`);
  }

  const rows = [
    ["training_entries", buildSampleTrainingEntries()],
    ["journal_entries", buildSampleJournalEntries()],
    ["weekly_checkins", [buildSampleCheckin()]],
  ];
  for (const [table, data] of rows) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: "POST",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify(data.map((r) => ({ user_id: userId, ...r }))),
    });
    if (!res.ok) throw new Error(`seed ${table} failed: ${res.status} ${await res.text()}`);
  }
}

function writeCredentialsFile() {
  const path = join(__dirname, ".demo-reviewer-credentials.local.json");
  writeFileSync(
    path,
    JSON.stringify({ email: EMAIL, password: PASSWORD, note: "Do not commit or share this file. See docs/APP-REVIEW-DEMO-ACCOUNT.md." }, null, 2),
  );
  return path;
}

async function run() {
  const existing = await findExisting();
  let userId = existing;

  if (existing) {
    console.log(`Found existing demo reviewer account (${existing.slice(0, 8)}…) — resetting.`);
    await resetPassword(existing);
    await upsertProfile(existing, false);
  } else {
    console.log("No existing demo reviewer account — creating one.");
    userId = await createAuthUser();
    await upsertProfile(userId, true);
  }

  await refreshSampleData(userId);
  const path = writeCredentialsFile();

  console.log(`\n✓ Demo reviewer account ready: ${EMAIL}`);
  console.log(`  Credentials written to ${path} (gitignored, not printed here).`);
}

run().catch((err) => {
  console.error("seed-demo-reviewer failed:", err.message);
  process.exit(1);
});
