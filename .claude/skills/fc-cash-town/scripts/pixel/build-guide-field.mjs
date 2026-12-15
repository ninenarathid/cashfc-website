// The raid guides' field pictures (the owner, 2026-12-15: "ของที่ต้องสังเกตุนอกจากบอส เช่นดวงตา ... ช่วย Gen ภาพออกมาให้ด้วย
// ขอให้ review ทุกไกท์ ที่มีอะไรแบบนี้"): the things in an arena a player watches that are not the boss (an eye, a statue,
// a small dragon, a clone in a stance), drawn on the strat maps by scripts/guides/render.mjs's `art` shape.
//
// Each sheet in work/out is a row of different things (prompts/guides/guide-field-<name>.txt), named left to right by
// prompts/guides/guide-field-<name>.ids (one id a line). Each is cut on the sheet's own grid to its true pixels, its
// holes filled and loose specks dropped (guide-cut.mjs), and written as one still.
//
//   node build-guide-field.mjs --out <tree> [--only id,id] [--look <png>]
//       writes <tree>/scripts/guides/field/<id>-<hash>.png and <tree>/scripts/guides/field-art.json (read by render.mjs;
//       the page never shows these, so they stay out of public/)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import * as L from "./pxlib.mjs";
import { closeSmallHoles, dropSpecks } from "./guide-cut.mjs";

const HERE = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Z]:)/, "$1");
const OUT = path.join(HERE, "work", "out");
const PROMPTS = path.join(HERE, "prompts", "guides");
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const TREE = arg("--out");
if (!TREE) throw new Error("--out <tree> is needed: the worktree whose scripts/guides/ the pictures go into");
const LOOK = arg("--look");
const ONLY = arg("--only") ? new Set(arg("--only").split(",")) : null;
// The sheet's grid is looked for in this range (the boss sheets came out at 3.5–4.8); GRID=<sheet>:<lo>-<hi>,… by hand.
const DEFAULT_RANGE = [3.5, 4.8];
const byHand = Object.fromEntries(String(process.env.GRID ?? "").split(",").filter(Boolean).map((p) => { const [id, r] = p.split(":"); return [id, r.split("-").map(Number)]; }));
// Colours a sheet is snapped to (48; PAL=<sheet>:<n>,… by hand): at 48 the Jagd Doll's small red lens went brown.
const palHand = { "uwu-tea": 96, ...Object.fromEntries(String(process.env.PAL ?? "").split(",").filter(Boolean).map((p) => { const [id, n] = p.split(":"); return [id, Number(n)]; })) };

const dir = path.join(TREE, "scripts", "guides", "field");
fs.mkdirSync(dir, { recursive: true });
const artFile = path.join(TREE, "scripts", "guides", "field-art.json");
const art = fs.existsSync(artFile) ? JSON.parse(fs.readFileSync(artFile, "utf8")) : {};
const looks = [], failed = [];

for (const file of fs.readdirSync(OUT).filter((n) => /^guide-field-[a-z0-9-]+\.png$/.test(n)).sort()) {
  const sheet = file.slice(0, -4), name = sheet.slice("guide-field-".length);
  const idsFile = path.join(PROMPTS, `${sheet}.ids`);
  if (!fs.existsSync(idsFile)) { console.log(`${sheet}: no ${path.basename(idsFile)}, skipped`); continue; }
  const ids = fs.readFileSync(idsFile, "utf8").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  if (ONLY && !ids.some((id) => ONLY.has(id))) continue;
  try {
    const raw = await L.loadRaw(path.join(OUT, file));
    const grid = L.detectGrid(raw, null, byHand[name] ?? DEFAULT_RANGE);
    const g = L.cellsOf(raw, grid);
    L.snap(g, L.paletteOf([g], palHand[name] ?? 48));
    const spans = L.spansOf(g, ids.length);
    if (spans.length !== ids.length) throw new Error(`${spans.length} things, not ${ids.length} (spans ${JSON.stringify(spans)})`);
    const figs = L.figures(g, spans);
    figs.forEach((set, k) => {
      const id = ids[k];
      if (ONLY && !ONLY.has(id)) return;
      // a field picture is one body: anything apart from it goes, up to 150 cells (the Liquid Hand's droplet was 60+)
      dropSpecks(g, set, id, 150);
      closeSmallHoles(g, set);
      const f = L.crop(g, set);
      looks.push({ id, f });
      art[id] = { pending: f };
    });
    console.log(`${sheet.padEnd(28)} grid ${grid.p.toFixed(2)}  ${ids.map((id, k) => `${id} ${art[id]?.pending ? `${art[id].pending.w}x${art[id].pending.h}` : "-"}`).join("  ")}`);
  } catch (err) { failed.push(sheet); console.log(`FAILED ${sheet}: ${err.message}`); }
}

// A thing whose lie on the floor is the mechanic and that is drawn once: the other way is the same pixels turned a
// quarter (exact for pixel art). Aloalo's Spring Crystals lie east-west or north-south.
const TURNED = { "aloalo-spring-crystal": "aloalo-spring-crystal-lying" };
for (const [to, from] of Object.entries(TURNED)) {
  const f = art[from]?.pending;
  if (!f) continue;
  const buf = Buffer.alloc(f.buf.length);
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) f.buf.copy(buf, ((f.w - 1 - x) * f.h + y) * 4, (y * f.w + x) * 4, (y * f.w + x) * 4 + 4);
  art[to] = { pending: { ...f, buf, w: f.h, h: f.w } };
  looks.push({ id: to, f: art[to].pending });
}

for (const [id, a] of Object.entries(art)) {
  if (!a.pending) continue;
  const f = a.pending;
  const png = await L.sharp(f.buf, { raw: { width: f.w, height: f.h, channels: 4 } }).png({ palette: false, compressionLevel: 9 }).toBuffer();
  const hash = crypto.createHash("sha256").update(png).digest("hex").slice(0, 10);
  for (const old of fs.readdirSync(dir)) if (new RegExp(`^${id}-[0-9a-f]{10}\\.png$`).test(old)) fs.rmSync(path.join(dir, old));
  fs.writeFileSync(path.join(dir, `${id}-${hash}.png`), png);
  art[id] = { src: `scripts/guides/field/${id}-${hash}.png`, w: f.w, h: f.h, frames: 1 };
}
if (failed.length) console.log(`not cut: ${failed.join(", ")}`);
const sorted = Object.fromEntries(Object.keys(art).sort().map((k) => [k, art[k]]));
fs.writeFileSync(artFile, JSON.stringify(sorted, null, 2) + "\n");
console.log(`wrote ${artFile} (${Object.keys(sorted).length} pictures)`);

if (LOOK && looks.length) {
  // each at 4x, on the guide's dark floor and on its light one, with its id
  const S = 4, gap = 14, tiles = [];
  for (const { id, f } of looks) {
    const big = await L.sharp(f.buf, { raw: { width: f.w, height: f.h, channels: 4 } }).resize(f.w * S, f.h * S, { kernel: "nearest" }).png().toBuffer();
    tiles.push({ id, big, w: f.w * S, h: f.h * S });
  }
  const cols = Math.min(6, tiles.length), cw = Math.max(...tiles.map((t) => t.w)) + gap, ch = Math.max(...tiles.map((t) => t.h)) + gap + 22;
  const rows = Math.ceil(tiles.length / cols), comp = [];
  tiles.forEach((t, k) => {
    const x = (k % cols) * cw * 2 + gap, y = Math.floor(k / cols) * ch + gap;
    comp.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cw * 2 - gap}" height="${ch - gap}"><rect width="${cw - gap / 2}" height="100%" fill="#2b3a52"/><rect x="${cw - gap / 2}" width="${cw - gap / 2}" height="100%" fill="#c9ccd2"/><text x="4" y="16" font-size="14" font-family="Arial" fill="#fff">${t.id}</text></svg>`), left: x, top: y });
    comp.push({ input: t.big, left: x + Math.round((cw - gap / 2 - t.w) / 2), top: y + 22 }, { input: t.big, left: x + cw - gap / 2 + Math.round((cw - gap / 2 - t.w) / 2), top: y + 22 });
  });
  await L.sharp({ create: { width: cols * cw * 2 + gap, height: rows * ch + gap, channels: 4, background: "#111" } }).composite(comp).png().toFile(LOOK);
  console.log(`look: ${LOOK}`);
}
