#!/usr/bin/env node
/*
 * Draws a guide's pictures again and puts them in place, changing nothing else.
 *
 *   node scripts/guides/repaint.mjs scripts/guides/data/<slug>.json [--all] [--dry] [--out <dir>]
 *
 * import.mjs replaces a guide whole: it deletes the guide's row and writes it
 * again, and what members said under the guide (guide_comments, v349, "on
 * delete cascade") goes with the row. This one only draws the step pictures
 * (and the cheatsheet) again, uploads them under new names, points the rows
 * already there at them, and then takes the old files out of the bucket.
 *
 * Made for the bosses on the maps (2026-12-14): by default only the pictures
 * with a boss on them are drawn again; --all draws every scene.
 *
 * A step is found by its place (sort = its index + 1) and must still carry the
 * data's name and phase and have a picture: one changed in the page since is
 * left as it is and listed. --dry draws and checks and writes nothing (with
 * --out, the new pictures are saved there to look at).
 *
 * Run from the project folder (it reads .env.local for the service key).
 */
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { sceneSvg, prepareBosses } from "./render.mjs";
import { cheatsheetPicture } from "./cheatsheet.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "../..");
const require = createRequire(import.meta.url);
const sharp = require(join(repo, "node_modules/sharp"));

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1] !== "--out");
const all = args.includes("--all");
const dry = args.includes("--dry");
const outDir = args.includes("--out") ? args[args.indexOf("--out") + 1] : null;
if (!file) { console.error("usage: repaint.mjs <fight.json> [--all] [--dry] [--out dir]"); process.exit(1); }

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8").split(/\r?\n/)
    .filter((l) => /^[A-Z0-9_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^["']|["']$/g, "")]),
);
const URL_ = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL_ || !KEY) { console.error("NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing from .env.local"); process.exit(1); }
const H = { apikey: KEY, authorization: `Bearer ${KEY}` };

async function rest(path, init = {}) {
  const r = await fetch(`${URL_}/rest/v1/${path}`, {
    ...init, headers: { ...H, "content-type": "application/json", prefer: "return=representation", ...(init.headers ?? {}) },
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`${init.method ?? "GET"} ${path}: ${r.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

async function upload(path, buf) {
  const r = await fetch(`${URL_}/storage/v1/object/guides/${path}`, {
    method: "POST", headers: { ...H, "content-type": "image/webp", "cache-control": "31536000", "x-upsert": "false" }, body: buf,
  });
  if (!r.ok) throw new Error(`upload ${path}: ${r.status} ${await r.text()}`);
}

async function removeFiles(paths) {
  if (!paths.length) return;
  const r = await fetch(`${URL_}/storage/v1/object/guides`, {
    method: "DELETE", headers: { ...H, "content-type": "application/json" }, body: JSON.stringify({ prefixes: paths }),
  });
  if (!r.ok) console.warn(`could not remove old pictures: ${r.status}`);
}

const rand = () => Math.random().toString(36).slice(2, 8).padEnd(4, "0");
const hasBoss = (scene) => scene?.boss != null && (!Array.isArray(scene.boss) || scene.boss.length > 0);
/** A new name in the same folder as the picture it replaces. */
let t = Date.now();
const nextTo = (old) => `${old.slice(0, old.lastIndexOf("/"))}/g-${t++}-${rand()}.webp`;

async function main() {
  const fight = JSON.parse(readFileSync(file, "utf8"));
  const g = fight.guide;
  const defaults = fight.defaults ?? {};
  await prepareBosses(fight);

  const [guide] = await rest(`guides?select=id,cheat_panels,cheat_pics,cheat_pics_en&slug=eq.${encodeURIComponent(g.slug)}`);
  if (!guide) throw new Error(`no guide ${g.slug} in the database: import it first`);
  // The cheatsheet changes only if its three fields are still what was read
  // here: the check rides on the write itself (jsonb equality), so nothing
  // saved in between is overwritten. A large cheatsheet's panels make a query
  // the gateway refuses (9,400 characters passed, 13,201 failed, 2026-12-14):
  // then the write carries the two picture lists, and the panels are read
  // again just before it. No page writes these fields; only these scripts do.
  const asRead = (k) => `${k}=eq.${encodeURIComponent(JSON.stringify(guide[k] ?? []))}`;
  const full = `id=eq.${guide.id}&${asRead("cheat_panels")}&${asRead("cheat_pics")}&${asRead("cheat_pics_en")}`;
  const sheetAsRead = full.length <= 9000 ? full : `id=eq.${guide.id}&${asRead("cheat_pics")}&${asRead("cheat_pics_en")}`;
  const rows = await rest(`guide_steps?select=id,sort,phase,name,picture&guide_id=eq.${guide.id}&order=sort`);
  const bySort = new Map(rows.map((r) => [r.sort, r]));

  const swaps = []; // { id, old, path, buf, w, h }
  const skipped = [];
  for (const [i, step] of fight.steps.entries()) {
    if (!step.scene || !(all || hasBoss(step.scene))) continue;
    const row = bySort.get(i + 1);
    const same = row && row.name === step.name.slice(0, 80) && (row.phase ?? null) === (step.phase ?? null) && row.picture;
    if (!same) { skipped.push(`#${i} ${step.en?.name ?? step.name}${row ? "" : " (no row)"}`); continue; }
    const { svg, w, h } = sceneSvg(step.scene, defaults, { slug: g.slug, step });
    const buf = await sharp(Buffer.from(svg)).webp({ quality: 90, smartSubsample: true }).toBuffer();
    swaps.push({ id: row.id, name: row.name, phase: row.phase, old: row.picture, path: nextTo(row.picture), buf, w, h, i });
  }

  // The cheatsheet: its panels with a boss, and the whole sheet, which shows every panel.
  let cheat = null;
  const panels = fight.cheatsheet?.panels ?? [];
  if (panels.length && (all || panels.some((p) => hasBoss(p.scene)))) {
    const live = guide.cheat_panels ?? [];
    const sameSheet = live.length === Math.min(16, panels.length)
      && live.every((p, k) => p.title === panels[k].title.slice(0, 60));
    if (!sameSheet) skipped.push("the cheatsheet (its panels differ from the data)");
    else {
      const next = live.map((p) => ({ ...p }));
      const files = [];
      for (const [k, panel] of panels.slice(0, 16).entries()) {
        if (!panel.scene || !next[k].path || !(all || hasBoss(panel.scene))) continue;
        const { svg } = sceneSvg({ frame: [1, 1], ...panel.scene }, defaults, { slug: g.slug, step: {} });
        const buf = await sharp(Buffer.from(svg)).webp({ quality: 88 }).toBuffer();
        const path = nextTo(next[k].path);
        files.push({ old: next[k].path, path, buf, name: `cheat-${k}` });
        next[k].path = path;
      }
      const sheets = {};
      for (const [lang, key] of [["th", "cheat_pics"], ["en", "cheat_pics_en"]]) {
        const old = guide[key]?.[0];
        if (!old?.path) continue;
        const { buf, w, h } = await cheatsheetPicture(fight.cheatsheet, defaults, lang, { slug: g.slug, step: {} });
        const path = nextTo(old.path);
        files.push({ old: old.path, path, buf, name: `sheet-${lang}` });
        sheets[key] = [{ ...old, path, w, h }];
      }
      cheat = { patch: { cheat_panels: next, ...sheets }, files };
    }
  }

  const n = swaps.length + (cheat?.files.length ?? 0);
  console.log(`${g.slug}: ${swaps.length} step pictures${cheat ? ` + ${cheat.files.length} cheatsheet pictures` : ""} to draw again`);
  if (skipped.length) console.log(`left as they are (changed in the page since, or missing):\n  ${skipped.join("\n  ")}`);
  if (outDir) {
    mkdirSync(outDir, { recursive: true });
    for (const s of swaps) writeFileSync(join(outDir, `${String(s.i).padStart(3, "0")}.webp`), s.buf);
    for (const f of cheat?.files ?? []) writeFileSync(join(outDir, `${f.name}.webp`), f.buf);
  }
  if (dry || !n) { if (dry) console.log(`dry run: nothing written (the cheatsheet's write is guarded by ${sheetAsRead === full ? "all three fields" : "its picture lists, the panels re-read"}, ${sheetAsRead.length} characters)`); return; }

  // New files first; a row moves to its new picture only once the file is
  // there, and only if it is still the row that was read: the same picture,
  // name and phase (someone may be editing the guide in the page meanwhile).
  const made = [...swaps, ...(cheat?.files ?? [])];
  let moved = 0, stale = 0, failed = null;
  try {
    for (const s of made) await upload(s.path, s.buf);
    for (const s of swaps) {
      const q = [`id=eq.${s.id}`, `picture=eq.${encodeURIComponent(s.old)}`, `name=eq.${encodeURIComponent(s.name)}`,
        s.phase == null ? "phase=is.null" : `phase=eq.${encodeURIComponent(s.phase)}`].join("&");
      const got = await rest(`guide_steps?${q}`, { method: "PATCH", body: JSON.stringify({ picture: s.path, pic_w: s.w, pic_h: s.h }) });
      if (got?.length === 1) moved++; else stale++;
    }
    if (cheat) {
      const panels = sheetAsRead === full ? null : (await rest(`guides?select=cheat_panels&id=eq.${guide.id}`))[0]?.cheat_panels;
      const got = panels === null || JSON.stringify(panels) === JSON.stringify(guide.cheat_panels)
        ? await rest(`guides?${sheetAsRead}`, { method: "PATCH", body: JSON.stringify(cheat.patch) }) : [];
      if (got?.length === 1) moved += cheat.files.length; else stale += cheat.files.length;
    }
  } catch (e) {
    failed = e;
  }

  // Tidy by what the database says now, not by what this run thinks it did (a
  // write can land with its answer lost): a file of this run, old or new, goes
  // only when no step and no cheatsheet points at it.
  const [steps, sheets] = await Promise.all([
    rest(`guide_steps?select=picture&guide_id=eq.${guide.id}`).catch(() => null),
    rest(`guides?select=cheat_panels,cheat_pics,cheat_pics_en&id=eq.${guide.id}`).catch(() => null),
  ]);
  if (!steps || !sheets) {
    console.error(`could not read the guide back, so nothing was taken out of the bucket; this run's files:\n  ${made.flatMap((s) => [s.old, s.path]).join("\n  ")}`);
    process.exit(1);
  }
  const used = new Set([
    ...steps.map((r) => r.picture),
    ...["cheat_panels", "cheat_pics", "cheat_pics_en"].flatMap((k) => (sheets[0]?.[k] ?? []).map((p) => p.path)),
  ].filter(Boolean));
  const loose = [...new Set(made.flatMap((s) => [s.old, s.path]))].filter((p) => !used.has(p));
  await removeFiles(loose);
  if (failed) {
    console.error(`stopped after ${moved} of ${n} (${stale} changed in the page since): ${failed.message ?? failed}; ${loose.length} files no row uses were taken out`);
    process.exit(1);
  }
  console.log(`written: ${moved} pictures in /guides/${g.slug}${stale ? `, ${stale} left (changed in the page since)` : ""}; ${loose.length} files no row uses taken out`);
}

main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
