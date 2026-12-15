#!/usr/bin/env node
/*
 * Draws a guide's pictures again and puts them in place, changing nothing else.
 *
 *   node scripts/guides/repaint.mjs scripts/guides/data/<slug>.json [--all] [--dry] [--out <dir>]
 *   node scripts/guides/repaint.mjs scripts/guides/data/<slug>.json --sweep      (a day or so later)
 *   node scripts/guides/repaint.mjs scripts/guides/data/<slug>.json --refs [--dry] [--out <dir>]
 *
 * import.mjs replaces a guide whole: it deletes the guide's row and writes it
 * again, and what members said under the guide (guide_comments, v349, "on
 * delete cascade") goes with the row. This one only draws the step pictures
 * (and the cheatsheet) again, uploads them under new names, points the rows
 * already there at them. A run takes nothing out of the bucket: a step
 * editor open meanwhile holds a picture's path (old, or new if it loaded
 * after the write) and writes it back on its next save, so a file taken out
 * at once could leave that step with a missing picture. The names of the
 * files the run left unused, old and new, go in
 * scripts/guides/.work/repaint-old/<slug>.json (not in git), and --sweep, run
 * once the open editors are gone, takes out the ones no step and no
 * cheatsheet points at then.
 *
 * Made for the bosses on the maps (2026-12-14): by default only the pictures
 * with a boss on them are drawn again; --all draws every scene.
 *
 * A step is found by its place (sort = its index + 1) and must still carry the
 * data's name and phase and have a picture: one changed in the page since is
 * left as it is and listed. --dry draws and checks and writes nothing (with
 * --out, the new pictures are saved there to look at).
 *
 * --refs puts the footage pictures (a step's refs cut from a video, files
 * under data/frames/) up again instead, after the frames were made again
 * (2026-12-15: annotate-frame's blur). A step's refs move to the new files
 * only if they are still what was read; the old files wait for --sweep.
 *
 * Run from the project folder (it reads .env.local for the service key).
 */
import { readFileSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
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
const sweep = args.includes("--sweep");
const refsOnly = args.includes("--refs");
if (!file) { console.error("usage: repaint.mjs <fight.json> [--all] [--dry] [--out dir] | <fight.json> --sweep | <fight.json> --refs [--dry] [--out dir]"); process.exit(1); }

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

/** Takes files out of the bucket; false when the storage refused. */
async function removeFiles(paths) {
  if (!paths.length) return true;
  const r = await fetch(`${URL_}/storage/v1/object/guides`, {
    method: "DELETE", headers: { ...H, "content-type": "application/json" }, body: JSON.stringify({ prefixes: paths }),
  });
  if (!r.ok) console.warn(`could not remove the pictures: ${r.status} ${await r.text()}`);
  return r.ok;
}

const rand = () => Math.random().toString(36).slice(2, 8).padEnd(4, "0");
const hasBoss = (scene) => (scene?.boss != null && (!Array.isArray(scene.boss) || scene.boss.length > 0))
  || (scene?.shapes ?? []).some((s) => s.t === "art"); // a boss's sprite or a thing's picture
/** A new name in the same folder as the picture it replaces. */
let t = Date.now();
const nextTo = (old) => `${old.slice(0, old.lastIndexOf("/"))}/g-${t++}-${rand()}.webp`;

/** What points at a guide's pictures now: its steps and its cheatsheet. Null when it cannot be read. */
async function inUse(guideId) {
  const [steps, sheets] = await Promise.all([
    rest(`guide_steps?select=picture,refs&guide_id=eq.${guideId}`).catch(() => null),
    rest(`guides?select=cheat_panels,cheat_pics,cheat_pics_en&id=eq.${guideId}`).catch(() => null),
  ]);
  if (!steps || !sheets) return null;
  return new Set([
    ...steps.map((r) => r.picture),
    ...steps.flatMap((r) => (r.refs ?? []).map((x) => x?.path)),
    ...["cheat_panels", "cheat_pics", "cheat_pics_en"].flatMap((k) => (sheets[0]?.[k] ?? []).map((p) => p.path)),
  ].filter(Boolean));
}

const ledgerOf = (slug) => join(repo, "scripts/guides/.work/repaint-old", `${slug}.json`);
const readLedger = (slug) => (existsSync(ledgerOf(slug)) ? JSON.parse(readFileSync(ledgerOf(slug), "utf8")) : []);
function writeLedger(slug, paths) {
  mkdirSync(dirname(ledgerOf(slug)), { recursive: true });
  writeFileSync(ledgerOf(slug), JSON.stringify([...new Set(paths)], null, 1));
}

async function main() {
  const fight = JSON.parse(readFileSync(file, "utf8"));
  const g = fight.guide;
  const defaults = fight.defaults ?? {};

  if (sweep) {
    const old = readLedger(g.slug);
    if (!old.length) { console.log(`nothing waiting to be taken out for ${g.slug}`); return; }
    const [guide] = await rest(`guides?select=id&slug=eq.${encodeURIComponent(g.slug)}`);
    if (!guide) throw new Error(`no guide ${g.slug} in the database`);
    const used = await inUse(guide.id);
    if (!used) throw new Error("could not read the guide back; nothing taken out");
    // A file a step points at (an editor wrote it back, or the run's write
    // landed) is in use: it stays, and leaves the list.
    const loose = old.filter((p) => !used.has(p));
    if (!(await removeFiles(loose))) { console.error("nothing taken out; the list is kept for the next --sweep"); process.exit(1); }
    writeLedger(g.slug, []);
    console.log(`${g.slug}: ${loose.length} unused pictures taken out${old.length - loose.length ? `, ${old.length - loose.length} in use and kept` : ""}`);
    return;
  }

  if (refsOnly) return refsRun(fight);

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

  // List what is left unused by what the database says now, not by what this
  // run thinks it did (a write can land with its answer lost); when it cannot
  // be read, list every file of the run: --sweep reads again before it takes
  // anything out.
  const used = await inUse(guide.id);
  const unused = [...new Set(made.flatMap((s) => [s.old, s.path]).filter(Boolean))].filter((p) => !used?.has(p));
  writeLedger(g.slug, [...readLedger(g.slug), ...unused]);
  if (failed) {
    console.error(`stopped after ${moved} of ${n} (${stale} changed in the page since): ${failed.message ?? failed}; ${unused.length} files wait for --sweep (${ledgerOf(g.slug)})`);
    process.exit(1);
  }
  console.log(`written: ${moved} pictures in /guides/${g.slug}${stale ? `, ${stale} left (changed in the page since)` : ""}; ${unused.length} unused files wait for --sweep (${ledgerOf(g.slug)})`);
}

/** --refs: the footage pictures of every step, from their files, under new names. */
async function refsRun(fight) {
  const g = fight.guide;
  const [guide] = await rest(`guides?select=id&slug=eq.${encodeURIComponent(g.slug)}`);
  if (!guide) throw new Error(`no guide ${g.slug} in the database: import it first`);
  const rows = await rest(`guide_steps?select=id,sort,phase,name,refs&guide_id=eq.${guide.id}&order=sort`);
  const bySort = new Map(rows.map((r) => [r.sort, r]));
  const swaps = []; // { id, refs (as read), next, files: [{ old, path, buf }] }
  const skipped = [];
  for (const [i, step] of fight.steps.entries()) {
    const local = (step.refs ?? []).slice(0, 4);
    if (!local.some((r) => r.src && !/^https?:\/\//.test(r.src))) continue;
    const row = bySort.get(i + 1);
    const live = row?.refs ?? [];
    const same = row && row.name === step.name.slice(0, 80) && (row.phase ?? null) === (step.phase ?? null)
      && live.length === local.length && live.every((x, k) => (x.url ?? null) === (local[k].url ?? null));
    if (!same) { skipped.push(`#${i} ${step.en?.name ?? step.name}${row ? "" : " (no row)"}`); continue; }
    const next = live.map((x) => ({ ...x }));
    const files = [];
    for (const [k, r] of local.entries()) {
      if (!r.src || /^https?:\/\//.test(r.src) || !live[k]?.path) continue;
      const src = readFileSync(resolve(dirname(resolve(file)), r.src));
      const m = await sharp(src).metadata();
      const scale = Math.min(1, 1000 / (m.width ?? 1000));
      const w = Math.round((m.width ?? 1000) * scale), h = Math.round((m.height ?? 750) * scale);
      const path = nextTo(live[k].path);
      files.push({ old: live[k].path, path, buf: await sharp(src).resize(w, h).webp({ quality: 85 }).toBuffer(), name: `${String(i).padStart(3, "0")}-${k}` });
      Object.assign(next[k], { path, w, h });
    }
    if (files.length) swaps.push({ id: row.id, refs: live, next, files });
  }
  const made = swaps.flatMap((s) => s.files);
  console.log(`${g.slug}: ${made.length} footage pictures in ${swaps.length} steps to put up again`);
  if (skipped.length) console.log(`left as they are (changed in the page since, or missing):\n  ${skipped.join("\n  ")}`);
  if (outDir) {
    mkdirSync(outDir, { recursive: true });
    for (const f of made) writeFileSync(join(outDir, `${f.name}.webp`), f.buf);
  }
  if (dry || !made.length) { if (dry) console.log("dry run: nothing written"); return; }
  let moved = 0, stale = 0, failed = null;
  try {
    for (const f of made) await upload(f.path, f.buf);
    for (const s of swaps) {
      const q = `id=eq.${s.id}&refs=eq.${encodeURIComponent(JSON.stringify(s.refs))}`;
      const got = await rest(`guide_steps?${q}`, { method: "PATCH", body: JSON.stringify({ refs: s.next }) });
      if (got?.length === 1) moved += s.files.length; else stale += s.files.length;
    }
  } catch (e) {
    failed = e;
  }
  const used = await inUse(guide.id);
  const unused = [...new Set(made.flatMap((f) => [f.old, f.path]))].filter((p) => !used?.has(p));
  writeLedger(g.slug, [...readLedger(g.slug), ...unused]);
  if (failed) {
    console.error(`stopped after ${moved} of ${made.length} (${stale} changed in the page since): ${failed.message ?? failed}; ${unused.length} files wait for --sweep (${ledgerOf(g.slug)})`);
    process.exit(1);
  }
  console.log(`written: ${moved} footage pictures in /guides/${g.slug}${stale ? `, ${stale} left (changed in the page since)` : ""}; ${unused.length} unused files wait for --sweep (${ledgerOf(g.slug)})`);
}

main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
