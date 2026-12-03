// Moves stored categories from the old 20 slugs to the 8 grouped ones (see LEGACY_CATEGORIES).
//
//   npm run migrate:categories            # dry run: shows what would change
//   npm run migrate:categories -- --apply # writes the changes
//
// Rewrites the `category` field on users, services, jobs and missed_searches. Safe to re-run:
// documents already on a current slug are left alone. The app reads old slugs correctly either
// way, so this is a tidy-up, not a requirement.

import fs from "node:fs";
import { applicationDefault, cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { LEGACY_CATEGORIES, isCategory } from "../src/lib/categories.ts";

for (const line of fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8").split(/\r?\n/) : []) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}

const keyPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
const credential = keyPath && fs.existsSync(keyPath) ? cert(JSON.parse(fs.readFileSync(keyPath, "utf8"))) : applicationDefault();
const app = initializeApp({ credential, projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID });
const db = getFirestore(app);

const apply = process.argv.includes("--apply");

for (const name of ["users", "services", "jobs", "missed_searches"]) {
  const snap = await db.collection(name).select("category").get();
  let batch = db.batch();
  let pending = 0;
  let changed = 0;
  const counts: Record<string, number> = {};
  for (const d of snap.docs) {
    const old = d.get("category");
    if (typeof old !== "string" || !old || isCategory(old)) continue;
    const next = LEGACY_CATEGORIES[old];
    if (!next) continue;
    counts[`${old} → ${next}`] = (counts[`${old} → ${next}`] ?? 0) + 1;
    changed++;
    if (!apply) continue;
    batch.update(d.ref, { category: next });
    if (++pending === 400) {
      await batch.commit();
      batch = db.batch();
      pending = 0;
    }
  }
  if (apply && pending) await batch.commit();
  console.log(`${name}: ${changed} of ${snap.size} ${apply ? "updated" : "to update"}`, counts);
}

if (!apply) console.log("\nDry run only. Re-run with --apply to write the changes.");
