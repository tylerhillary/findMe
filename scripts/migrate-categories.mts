// Moves stored categories onto the current ones (see CATEGORIES and LEGACY_CATEGORIES).
//
//   npm run migrate:categories            # dry run: shows what would change
//   npm run migrate:categories -- --apply # writes the changes
//
// Rewrites the `category` field on users, services, jobs and missed_searches:
//  1. Old slugs (e.g. "design", "wellness") go to their current category.
//  2. Records saved while some groups were merged (Creative incl. design, Beauty incl. fashion,
//     Events incl. food) are split back out from their own text: a pro's headline and skills,
//     a service's or job's title and description. Missed searches are exact: their id is a hash
//     of the original search, so the original category is recovered from it.
// Safe to re-run. Check the dry run's list before applying.

import fs from "node:fs";
import { createHash } from "node:crypto";
import { applicationDefault, cert, initializeApp } from "firebase-admin/app";
import { getFirestore, type DocumentData } from "firebase-admin/firestore";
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

/** Groups that were merged for a while, and the words that pull a record out into its own category. */
const SPLITS: Record<string, { to: string; words: RegExp; stay: RegExp }> = {
  creative: {
    to: "fashion",
    words: /\b(design|designer|designs|logo|brand|branding|graphic|graphics|ui|ux|figma|illustrat\w*|flyer|poster|fashion)\b/gi,
    stay: /\b(photo\w*|video\w*|film\w*|drone|cinemat\w*|editing|editor|music|audio|beat\w*|dj|writ\w*|translat\w*|story|storytelling|media)\b/gi,
  },
  beauty: {
    to: "fashion",
    words: /\b(tailor\w*|fashion|sew\w*|aso[- ]?ebi|ankara|agbada|native|kaftan|shoe\w*|cobbler|cloth\w*|dress\w*|outfit\w*|bespoke|stitch\w*|crochet\w*|wear)\b/gi,
    stay: /\b(makeup|mua|hair|braid\w*|barb\w*|nail\w*|gele|spa|massage|fitness|gym|wellness|skin\w*|lash\w*)\b/gi,
  },
  events: {
    to: "food",
    words: /\b(food|cater\w*|chef|cook\w*|cake\w*|bak\w*|small chops|jollof|soup\w*|meal\w*|pastr\w*|snack\w*|kitchen|puff|savour\w*|sweets|delicious)\b/gi,
    stay: /\b(event planner|planning|decor\w*|dj|mc|hall|canopy|chairs|rental\w*|short-?let|hotel|apartment|lodge)\b/gi,
  },
};

const ALL_OLD = Object.keys(LEGACY_CATEGORIES);
const textOf: Record<string, (d: DocumentData) => string> = {
  users: (d) => [d.headline, d.businessName, ...(d.skills ?? []).map((s: { name?: string }) => s?.name)].filter(Boolean).join(" · "),
  services: (d) => [d.title, d.description].filter(Boolean).join(" · "),
  jobs: (d) => [d.title, d.details].filter(Boolean).join(" · "),
  missed_searches: (d) => d.q ?? "",
};

const why = new Map<string, string>();

function decide(name: string, id: string, d: DocumentData): string | null {
  const cat = d.category;
  if (typeof cat !== "string" || !cat) return null;
  if (!isCategory(cat)) return LEGACY_CATEGORIES[cat] ?? null;
  const split = SPLITS[cat];
  if (!split) return null;
  if (name === "missed_searches") {
    // The id is sha1("q|category|state"): find which original category produced it.
    const orig = ALL_OLD.find((o) => createHash("sha1").update(`${d.q ?? ""}|${o}|${d.state ?? ""}`).digest("hex").slice(0, 24) === id);
    const next = orig ? LEGACY_CATEGORIES[orig] : null;
    return next && next !== cat ? next : null;
  }
  const text = textOf[name](d);
  const move = text.match(split.words) ?? [];
  const stay = text.match(split.stay) ?? [];
  why.set(`${name}/${id}`, `moves on [${move.join(", ")}] vs stays on [${stay.join(", ")}]`);
  return move.length > stay.length ? split.to : null;
}

for (const name of ["users", "services", "jobs", "missed_searches"]) {
  const snap = await db.collection(name).get();
  let batch = db.batch();
  let pending = 0;
  let changed = 0;
  for (const doc of snap.docs) {
    const d = doc.data();
    const next = decide(name, doc.id, d);
    if (!next || next === d.category) continue;
    changed++;
    console.log(`  ${name}/${doc.id}: ${d.category} → ${next}   “${textOf[name](d).slice(0, 80)}”  ${why.get(`${name}/${doc.id}`) ?? "(old slug)"}`);
    if (!apply) continue;
    batch.update(doc.ref, { category: next });
    if (++pending === 400) {
      await batch.commit();
      batch = db.batch();
      pending = 0;
    }
  }
  if (apply && pending) await batch.commit();
  console.log(`${name}: ${changed} of ${snap.size} ${apply ? "updated" : "to update"}\n`);
}

if (!apply) console.log("Dry run only. Re-run with --apply to write the changes.");
