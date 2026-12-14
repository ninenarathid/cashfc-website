// The raid guides' boss sprites (the owner, 2026-12-14, an exception to his rule of the game's own icons only:
// "ยกเว้นกฏครับ ช่วยทำเป็น pixel art แบบยืนเฉยๆ ไม่กี่เฟรม เอามาใช้กับ timeline"): each sheet in work/out is six frames
// of one idle loop in a row (prompts/guides/), cut to its true pixels on pxlib's grid, every frame laid on the first
// where most of their cells agree (the torso and head, which the prompt keeps still while the wings beat), and
// written as one strip of equal frames for CSS steps() to play.
//
//   node build-guide-bosses.mjs --out <tree>     writes <tree>/public/guides/bosses/<id>-<hash>.png and
//                                                <tree>/lib/guides/boss-art.json (read by lib/guides/bosses.ts)
//   node build-guide-bosses.mjs --look <png>     also lays every strip at 4x on the panel's colour, and every
//                                                loop's frames on one another (a still torso reads crisp there)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import * as L from "./pxlib.mjs";

const HERE = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Z]:)/, "$1");
const OUT = path.join(HERE, "work", "out");
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const TREE = arg("--out");
if (!TREE) throw new Error("--out <tree> is needed: the worktree whose public/ and lib/ the sprites go into");
const LOOK = arg("--look");

// [sheet, id, range of the canvas pixels to one of the sprite's, the sheet whose grid it is cut on]. Each range is the
// sheet's own grid, the finest that still shows crisp squares (work/icon-try.mjs, 2026-12-14): the model drew them at
// about 4; cut at its double (7) Nael's face was one white block.
const SHEETS = [
  ["guide-boss-twintania", "twintania", [4.2, 4.5]],
  ["guide-boss-nael", "nael", [3.7, 3.95]],
  ["guide-boss-bahamut", "bahamut", [3.9, 4.1]],
  // (an in-place recolour of Bahamut's sheet: cut on its grid, so the two are one creature to the pixel)
  ["guide-boss-golden", "golden", [3.9, 4.1], "guide-boss-bahamut"],
];
const FRAMES = 6;
// Every other guide-boss sheet in work/out (the rest of the guides, 2026-12-14) is cut on its own finest grid in this
// range unless named above; GRID=<id>:<lo>-<hi>,… sets one by hand where the look shows it cut wrong. Darya, Vamp
// Fatale and Neo Exdeath come out at the range's edge: widened, their comb scores a little higher at 5.1–5.3, but by
// no more than x and y disagree with each other, and both cuts looked alike at 6x (2026-12-14), so they keep 4.8.
const DEFAULT_RANGE = [3.5, 4.8];
// A gamma on the colours of a boss too dark to read on the guide's dark panel, the cells kept as they are: Codex's UI
// read (2026-12-14) found Nidhogg's head, body and wing sinking into the background in DSR's chips and P6 heading;
// Lindwurm II is darker still by measure (mean lightness 26 of 255). 0.7 and 0.8 chosen from 1, 0.8, 0.7, 0.6 side by side.
const LIFT = { nidhogg: 0.7, "lindwurm-ii": 0.8 };
const named = new Set(SHEETS.map((s) => s[0]));
const byHand = Object.fromEntries(String(process.env.GRID ?? "").split(",").filter(Boolean).map((p) => { const [id, r] = p.split(":"); return [id, r.split("-").map(Number)]; }));
for (const file of fs.readdirSync(OUT).filter((n) => /^guide-boss-[a-z0-9-]+\.png$/.test(n)).sort()) {
  const sheet = file.slice(0, -4), id = sheet.slice("guide-boss-".length);
  if (!named.has(sheet)) SHEETS.push([sheet, id, byHand[id] ?? DEFAULT_RANGE]);
}
// --only id,id: cut those alone; the others in boss-art.json are kept as they are.
const ONLY = arg("--only") ? new Set(arg("--only").split(",")) : null;
const failed = [];

/** An empty patch the figure closes in on, of `most` cells or fewer, takes the colour most of its rim has
 *  (the owner's rule, "ข้างในถมสีให้เต็ม"; build-scenery's closeSmallHoles). */
function closeSmallHoles(g, set, most = 4) {
  const seen = new Set(), b = L.bbox(g, set);
  for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) {
    const start = y * g.GW + x;
    if (set.has(start) || seen.has(start)) continue;
    const patch = [start]; let open = false;
    seen.add(start);
    for (let n = 0; n < patch.length; n++) {
      const i = patch[n], px = i % g.GW, py = (i / g.GW) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = px + dx, Y = py + dy, j = Y * g.GW + X;
        if (X < b.x0 || X > b.x1 || Y < b.y0 || Y > b.y1) { open = true; continue; }
        if (!set.has(j) && !seen.has(j)) { seen.add(j); patch.push(j); }
      }
    }
    if (open || patch.length > most) continue;
    const near = new Map();
    for (const i of patch) for (const j of [i - 1, i + 1, i - g.GW, i + g.GW]) if (set.has(j)) { const k = [g.c[j * 4], g.c[j * 4 + 1], g.c[j * 4 + 2]].join(); near.set(k, (near.get(k) ?? 0) + 1); }
    const [r, gr, bl] = [...near].sort((p, q) => q[1] - p[1])[0][0].split(",").map(Number);
    for (const i of patch) { g.c.set([r, gr, bl, 255], i * 4); set.add(i); }
    console.log(`  filled a hole of ${patch.length} at ${x},${y}`);
  }
}

/** Bits of a frame not joined to its body, of fewer than `most` cells, are taken away (with a `gap` of 0 or more,
 *  only those further than that from it): by the owner's rule, "outside the outline nothing". The 64 bosses of
 *  2026-12-14 had two: a rose two cells off Zelenia's skirt in three frames, and Living Liquid's loose droplets. */
function dropSpecks(g, set, what, most = 60, gap = -1) {
  const seen = new Set(), parts = [];
  for (const start of set) {
    if (seen.has(start)) continue;
    const part = [start]; seen.add(start);
    for (let n = 0; n < part.length; n++) {
      const i = part[n], px = i % g.GW, py = (i / g.GW) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const j = (py + dy) * g.GW + (px + dx);
        if (set.has(j) && !seen.has(j)) { seen.add(j); part.push(j); }
      }
    }
    parts.push(part);
  }
  parts.sort((p, q) => q.length - p.length);
  const body = new Set(parts[0]);
  const near = (p) => p.some((i) => { const x = i % g.GW, y = (i / g.GW) | 0;
    for (let dy = -gap; dy <= gap; dy++) for (let dx = -gap; dx <= gap; dx++) if (body.has((y + dy) * g.GW + x + dx)) return true;
    return false; });
  for (const p of parts.slice(1)) if (p.length < most && (gap < 0 || !near(p))) {
    for (const i of p) set.delete(i);
    console.log(`  ${what}: a speck of ${p.length} away`);
  }
}

/** Where frame `b` lies on frame `a` (b's 0,0 at a's ox,oy): the move at which the most opaque cells agree in colour. */
function lay(a, b, guess) {
  let best = { n: -1, ox: guess.ox, oy: guess.oy };
  for (let oy = guess.oy - 10; oy <= guess.oy + 10; oy++) for (let ox = guess.ox - 14; ox <= guess.ox + 14; ox++) {
    let n = 0;
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      const X = x + ox, Y = y + oy;
      if (X < 0 || Y < 0 || X >= a.w || Y >= a.h) continue;
      const i = (Y * a.w + X) * 4, j = (y * b.w + x) * 4;
      if (a.buf[i + 3] && b.buf[j + 3] && Math.abs(a.buf[i] - b.buf[j]) + Math.abs(a.buf[i + 1] - b.buf[j + 1]) + Math.abs(a.buf[i + 2] - b.buf[j + 2]) < 40) n++;
    }
    if (n > best.n) best = { n, ox, oy };
  }
  return best;
}

const pub = path.join(TREE, "public", "guides", "bosses");
fs.mkdirSync(pub, { recursive: true });
const artFile = path.join(TREE, "lib", "guides", "boss-art.json");
const art = fs.existsSync(artFile) ? JSON.parse(fs.readFileSync(artFile, "utf8")) : {};
const grids = new Map(), looks = [];

for (const [sheet, id, range, like] of SHEETS) {
  if (ONLY && !ONLY.has(id)) continue;
  const file = path.join(OUT, `${sheet}.png`);
  if (!fs.existsSync(file)) { console.log(`no ${sheet}`); continue; }
  try {
  const raw = await L.loadRaw(file);
  const grid = like && grids.has(like) ? L.detectGrid(raw, grids.get(like).p, range) : L.detectGrid(raw, null, range);
  grids.set(sheet, grid);
  const g = L.cellsOf(raw, grid);
  L.snap(g, L.paletteOf([g], 48));
  const spans = L.spansOf(g, FRAMES);
  if (spans.length !== FRAMES) throw new Error(`${sheet}: ${spans.length} figures, not ${FRAMES} (spans ${JSON.stringify(spans)})`);
  const figs = L.figures(g, spans);
  const frames = figs.map((set, k) => { dropSpecks(g, set, `${id} frame ${k + 1}`); closeSmallHoles(g, set); return L.crop(g, set); });
  // every frame laid on the first: the guess is the same bottom row and the same middle, then the best agreement
  const placed = frames.map((f, k) => {
    if (!k) return { ox: 0, oy: 0, n: f.w * f.h };
    const a = frames[0];
    return lay(a, f, { ox: Math.round((a.w - f.w) / 2), oy: (f.y0 - a.y0) });
  });
  // A frame drawn in another pose (its still parts agree with the first's in under a third of what the best frame
  // does) would make the loop jump: the frame before it is held in its place (Kefka's and Shiva's fourth, 2026-12-14).
  const best = Math.max(...placed.slice(1).map((p) => p.n));
  for (let k = 1; k < FRAMES; k++) if (placed[k].n < best * 0.35) {
    console.log(`  ${id}: frame ${k + 1} agrees ${placed[k].n} of ${best}: frame ${k} held in its place`);
    frames[k] = frames[k - 1]; placed[k] = placed[k - 1];
  }
  const x0 = Math.min(...placed.map((p) => p.ox)), y0 = Math.min(...placed.map((p) => p.oy));
  const x1 = Math.max(...placed.map((p, k) => p.ox + frames[k].w)), y1 = Math.max(...placed.map((p, k) => p.oy + frames[k].h));
  const W = x1 - x0, H = y1 - y0;
  const strip = Buffer.alloc(W * FRAMES * H * 4);
  frames.forEach((f, k) => {
    const dx = placed[k].ox - x0 + k * W, dy = placed[k].oy - y0;
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
      const j = (y * f.w + x) * 4;
      if (f.buf[j + 3]) f.buf.copy(strip, ((y + dy) * W * FRAMES + (x + dx)) * 4, j, j + 4);
    }
  });
  if (LIFT[id]) for (let i = 0; i < strip.length; i += 4) if (strip[i + 3]) for (let c = 0; c < 3; c++) strip[i + c] = Math.round(255 * Math.pow(strip[i + c] / 255, LIFT[id]));
  const png = await L.sharp(strip, { raw: { width: W * FRAMES, height: H, channels: 4 } }).png({ palette: false, compressionLevel: 9 }).toBuffer();
  const hash = crypto.createHash("sha256").update(png).digest("hex").slice(0, 10);
  for (const old of fs.readdirSync(pub)) if (new RegExp(`^${id}-[0-9a-f]{10}\\.png$`).test(old)) fs.rmSync(path.join(pub, old));
  fs.writeFileSync(path.join(pub, `${id}-${hash}.png`), png);
  art[id] = { src: `/guides/bosses/${id}-${hash}.png`, w: W, h: H, frames: FRAMES };
  console.log(`${id.padEnd(10)} grid ${grid.p.toFixed(2)}  frames ${frames.map((f) => `${f.w}x${f.h}`).join(" ")}  -> ${W}x${H} a frame`
    + `  (laid on the first: ${placed.slice(1).map((p) => `${p.ox},${p.oy} ${p.n}`).join("  ")})  ${(png.length / 1024).toFixed(1)} KB`);
  looks.push({ id, strip, W, H });
  } catch (err) { failed.push(id); console.log(`FAILED ${id}: ${err.message}`); }
}
if (failed.length) console.log(`not cut: ${failed.join(", ")}`);
fs.writeFileSync(artFile, JSON.stringify(art, null, 2) + "\n");
console.log(`wrote ${artFile}`);

if (LOOK) {
  // each strip at 4x on #1e1d20, and beside it every frame laid on one another at a sixth each
  const S = 4, gap = 12, rows = [];
  for (const { strip, W, H } of looks) {
    const big = await L.sharp(strip, { raw: { width: W * FRAMES, height: H, channels: 4 } }).resize(W * FRAMES * S, H * S, { kernel: "nearest" }).png().toBuffer();
    const onion = Buffer.alloc(W * H * 4);
    for (let k = 0; k < FRAMES; k++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const j = (y * W * FRAMES + k * W + x) * 4, o = (y * W + x) * 4;
      if (strip[j + 3]) { for (let c = 0; c < 3; c++) onion[o + c] = Math.min(255, onion[o + c] + strip[j + c] / FRAMES); onion[o + 3] = 255; }
    }
    const on = await L.sharp(onion, { raw: { width: W, height: H, channels: 4 } }).resize(W * S, H * S, { kernel: "nearest" }).png().toBuffer();
    rows.push({ big, on, w: W * FRAMES * S, h: H * S, ow: W * S });
  }
  const width = Math.max(...rows.map((r) => r.w + gap + r.ow)) + gap * 2, height = rows.reduce((t, r) => t + r.h + gap, gap);
  let top = gap; const comp = [];
  for (const r of rows) { comp.push({ input: r.big, left: gap, top }, { input: r.on, left: gap * 2 + r.w, top }); top += r.h + gap; }
  await L.sharp({ create: { width, height, channels: 4, background: "#1e1d20" } }).composite(comp).png().toFile(LOOK);
  console.log(`look: ${LOOK}`);
}
