// game8's picture | ours | ours laid over game8's at half strength, for every scene step (or the steps given).
// usage (from the worktree root): node scripts/guides/builders/m2s/m2s/tools/overlay.mjs <data.json> <outdir> [step ...]
import { readFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { sceneSvg } from "../../../../render.mjs";
const require = createRequire(import.meta.url);
const sharp = require("sharp");
const [file, out, ...only] = process.argv.slice(2);
const d = JSON.parse(readFileSync(file, "utf8"));
const urls = readFileSync("scripts/guides/.work/m2s/imgs.txt", "utf8").split(/\r?\n/).filter(Boolean);
mkdirSync(out, { recursive: true });
const C = 330, P = 6, L = 18, perSheet = 4;
const rows = [];
for (const [i, s] of d.steps.entries()) {
  if (!s.scene || !s.game8?.[0]) continue;
  if (only.length && !only.includes(String(i))) continue;
  const k = urls.indexOf(s.game8[0]) + 1;
  rows.push({ i, k, s });
}
for (let n = 0; n * perSheet < rows.length; n++) {
  const chunk = rows.slice(n * perSheet, (n + 1) * perSheet);
  const comps = []; let svg = "";
  for (const [r, { i, k, s }] of chunk.entries()) {
    const y = r * (C + L + P);
    const g = await sharp(`scripts/guides/.work/m2s/dl/img/${String(k).padStart(2, "0")}.png`).flatten({ background: "#fff" }).resize(C, C).png().toBuffer();
    const o = await sharp(Buffer.from(sceneSvg(s.scene, d.defaults).svg)).resize(C, C).png().toBuffer();
    const half = await sharp(o).ensureAlpha(0.5).composite([{ input: Buffer.from([0, 0, 0, 128]), raw: { width: 1, height: 1, channels: 4 }, tile: true, blend: "dest-in" }]).png().toBuffer();
    const mix = await sharp(g).composite([{ input: half }]).png().toBuffer();
    comps.push({ input: g, left: 0, top: y + L }, { input: o, left: C + P, top: y + L }, { input: mix, left: 2 * (C + P), top: y + L });
    svg += `<text x="4" y="${y + 14}" font-size="13" fill="#ffd27a" font-family="Arial">step ${i} · game8 ${k} · ${s.en.name.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>`;
  }
  const W = 3 * (C + P), H = chunk.length * (C + L + P);
  const name = `${out}/ov-${n + 1}.png`;
  await sharp({ create: { width: W, height: H, channels: 3, background: "#2a2a30" } })
    .composite([...comps, { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${svg}</svg>`), left: 0, top: 0 }]).png().toFile(name);
  console.log(name);
}
