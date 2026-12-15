// game8's picture | ours | ours laid over game8's at half strength, for every scene step (or the steps given).
// game8's 24 and 38 are crops of the square board: they are put back on a 440x440 board at their offsets first
// (24 at y -2 px, 38 at y +13.5 px); 26 is a close-up, compared at its own shape.
// usage (from the worktree root): node scripts/guides/builders/m7s/m7s/tools/overlay.mjs <data.json> <outdir> [step ...]
import { readFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { sceneSvg } from "../../../../render.mjs";
const require = createRequire(import.meta.url);
const sharp = require("sharp");
const [file, out, ...only] = process.argv.slice(2);
const d = JSON.parse(readFileSync(file, "utf8"));
const urls = readFileSync("scripts/guides/.work/m7s/imgs.txt", "utf8").split(/\r?\n/).filter(Boolean);
mkdirSync(out, { recursive: true });
const C = 330, P = 6, L = 18, perSheet = 4;
const OFFSET = { 24: -2, 38: 13.5 };
const rows = [];
for (const [i, s] of d.steps.entries()) {
  if (!s.scene || !s.game8?.[0]) continue;
  if (only.length && !only.includes(String(i))) continue;
  const k = urls.indexOf(s.game8[0]) + 1;
  rows.push({ i, k, s });
}
async function game8(k, w, h) {
  const src = `scripts/guides/.work/m7s/dl/img/${String(k).padStart(2, "0")}.png`;
  if (OFFSET[k] === undefined) return sharp(src).flatten({ background: "#fff" }).resize(w, h, { fit: "fill" }).png().toBuffer();
  const m = await sharp(src).metadata();
  const top = Math.round(OFFSET[k]);
  const piece = await sharp(src).flatten({ background: "#fff" }).extract({ left: 0, top: Math.max(0, -top), width: m.width, height: m.height - Math.max(0, -top) }).png().toBuffer();
  const board = await sharp({ create: { width: 440, height: 440, channels: 3, background: "#fff" } })
    .composite([{ input: piece, left: 0, top: Math.max(0, top) }]).png().toBuffer();
  return sharp(board).resize(w, h).png().toBuffer();
}
for (let n = 0; n * perSheet < rows.length; n++) {
  const chunk = rows.slice(n * perSheet, (n + 1) * perSheet);
  const comps = []; let svg = ""; let y = 0;
  for (const { i, k, s } of chunk) {
    const fr = s.scene.frame ?? d.defaults.frame ?? [1, 1];
    const h = Math.round((C * fr[1]) / fr[0]);
    const g = await game8(k, C, h);
    const o = await sharp(Buffer.from(sceneSvg(s.scene, d.defaults).svg)).resize(C, h).png().toBuffer();
    const half = await sharp(o).ensureAlpha(0.5).composite([{ input: Buffer.from([0, 0, 0, 128]), raw: { width: 1, height: 1, channels: 4 }, tile: true, blend: "dest-in" }]).png().toBuffer();
    const mix = await sharp(g).composite([{ input: half }]).png().toBuffer();
    comps.push({ input: g, left: 0, top: y + L }, { input: o, left: C + P, top: y + L }, { input: mix, left: 2 * (C + P), top: y + L });
    svg += `<text x="4" y="${y + 14}" font-size="13" fill="#ffd27a" font-family="Arial">step ${i} · game8 ${k} · ${s.en.name.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>`;
    y += h + L + P;
  }
  const W = 3 * (C + P);
  const name = `${out}/ov-${n + 1}.png`;
  await sharp({ create: { width: W, height: y, channels: 3, background: "#2a2a30" } })
    .composite([...comps, { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${y}">${svg}</svg>`), left: 0, top: 0 }]).png().toFile(name);
  console.log(name);
}
