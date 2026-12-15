// A footage picture readers understand without the video: a wide crop that
// keeps the arena, every bit of Japanese text blurred away, and our own
// marks (a ring or arrow and a short Thai label) on what to watch.
// usage: node annotate-frame.cjs <spec.json> [--again]
//   --again: made from the picture already at spec.out (no video frame needed):
//   its blur boxes are blurred again as below, our marks are kept as they are,
//   and nothing outside the boxes changes (2026-12-15, after the blur fix).
// spec: { src, out, crop: [x,y,w,h], blur: [[x,y,w,h],...] (in crop coords),
//         marks: [{ t: "ring", at: [x,y], r } | { t: "arrow", from: [x,y], to: [x,y] }
//                 | { t: "label", at: [x,y], lines: ["…"], anchor?: "start"|"middle" }],
//         width: 1000 }
const fs = require("fs");
const sharp = require("sharp");
const spec = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const GOLD = "#ffd23f";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** The blur boxes (crop coordinates) blurred on img, drawn at `scale` of the crop. */
async function blurred(img, boxes, cw, ch, scale = 1) {
  const meta = await sharp(img).metadata();
  const comps = [];
  for (const [x, y, w, h] of boxes) {
    const X0 = Math.max(0, x), Y0 = Math.max(0, y), W0 = Math.min(w, cw - X0), H0 = Math.min(h, ch - Y0);
    // Blur: pixelate then blur hard, so no stroke of a letter is left. Two pipelines: sharp
    // keeps only the last resize of one, which skipped the pixelate. Blocks grow with the
    // box (a fifth of its short side, 8 to 20 px) and the blur is a block wide: with 8 px
    // blocks a big bold title stayed legible, with uncapped blocks a large box became
    // coarse patches.
    const b = Math.min(20, Math.max(8, Math.round(Math.min(W0, H0) / 5))) * scale;
    const X = Math.round(X0 * scale), Y = Math.round(Y0 * scale);
    const W = Math.min(Math.round(W0 * scale), meta.width - X), H = Math.min(Math.round(H0 * scale), meta.height - Y);
    if (W < 1 || H < 1) continue;
    const small = await sharp(img).extract({ left: X, top: Y, width: W, height: H })
      .resize(Math.max(1, Math.round(W / b)), Math.max(1, Math.round(H / b)), { kernel: "nearest" }).toBuffer();
    const piece = await sharp(small).resize(W, H, { kernel: "nearest" }).blur(Math.max(0.3, b)).toBuffer();
    comps.push({ input: piece, left: X, top: Y, box: [X, Y, W, H] });
  }
  return { img: comps.length ? await sharp(img).composite(comps.map(({ box, ...c }) => c)).toBuffer() : img, boxes: comps.map((c) => c.box) };
}

/** Our marks, drawn at the crop's own scale, as one svg. */
async function marksSvg(cw, ch, labels = []) {
  const parts = [];
  for (const m of spec.marks ?? []) {
    if (m.t === "ring") {
      parts.push(`<circle cx="${m.at[0]}" cy="${m.at[1]}" r="${m.r}" fill="none" stroke="#000" stroke-opacity="0.55" stroke-width="11"/>`);
      parts.push(`<circle cx="${m.at[0]}" cy="${m.at[1]}" r="${m.r}" fill="none" stroke="${GOLD}" stroke-width="6"/>`);
    } else if (m.t === "arrow") {
      const [x1, y1] = m.from, [x2, y2] = m.to;
      const a = Math.atan2(y2 - y1, x2 - x1), L = 26;
      const h1 = [x2 - L * Math.cos(a - 0.45), y2 - L * Math.sin(a - 0.45)], h2 = [x2 - L * Math.cos(a + 0.45), y2 - L * Math.sin(a + 0.45)];
      for (const [c, w] of [["#000", 13], [GOLD, 7]]) {
        parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-opacity="${c === "#000" ? 0.55 : 1}" stroke-width="${w}" stroke-linecap="round"/>`);
        parts.push(`<polyline points="${h1.join(",")} ${x2},${y2} ${h2.join(",")}" fill="none" stroke="${c}" stroke-opacity="${c === "#000" ? 0.55 : 1}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
      }
    } else if (m.t === "label") {
      const size = m.size ?? 34, lh = Math.round(size * 1.3), pad = 14;
      // The box fits the text as drawn (Thai vowel and tone marks take no width).
      const drawn = async (l) => (await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${l.length * size + 40}" height="${size * 2}"><text x="20" y="${size * 1.4}" font-family="Leelawadee UI, Tahoma, Arial" font-size="${size}" font-weight="700" fill="#fff">${esc(l)}</text></svg>`)).trim().toBuffer({ resolveWithObject: true })).info.width;
      const width = Math.max(...(await Promise.all(m.lines.map(drawn)))) + pad * 2;
      const height = m.lines.length * lh + pad * 1.4;
      const anchor = m.anchor ?? "start";
      const x0 = anchor === "middle" ? m.at[0] - width / 2 : m.at[0];
      labels.push([x0, m.at[1], width, height]);
      parts.push(`<rect x="${x0}" y="${m.at[1]}" width="${width}" height="${height}" rx="12" fill="#101216" fill-opacity="0.82" stroke="${GOLD}" stroke-width="3"/>`);
      m.lines.forEach((l, i) => parts.push(
        `<text x="${x0 + pad}" y="${m.at[1] + pad * 0.7 + (i + 1) * lh - size * 0.28}" font-family="Leelawadee UI, Tahoma, Arial" font-size="${size}" font-weight="700" fill="${i === 0 ? GOLD : "#ffffff"}">${esc(l)}</text>`));
    }
  }
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="${ch}">${parts.join("")}</svg>`);
}

(async () => {
  const [cx, cy, cw, ch] = spec.crop;
  if (process.argv.includes("--again")) {
    const pic = fs.readFileSync(spec.out);
    const { width: W, height: H } = await sharp(pic).metadata();
    const scale = W / cw;
    const { img, boxes } = await blurred(await sharp(pic).png().toBuffer(), spec.blur ?? [], cw, ch, scale);
    // Our marks stay as they were drawn: the picture's own pixels come back wherever a mark
    // is, with a few pixels to spare (older frames were drawn with older label code, so
    // marks drawn again here would not sit exactly on them).
    const labels = [];
    const marks = await sharp(await sharp(await marksSvg(cw, ch, labels)).png().toBuffer()).resize(W, H).png().toBuffer();
    // A label kept whole and wide: older label code drew wider boxes than this one measures.
    const wide = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${labels.map(([x, y, w, h]) =>
      `<rect x="${(x - 20) * scale}" y="${(y - 20) * scale}" width="${(w * 1.5 + 40) * scale}" height="${(h + 40) * scale}" fill="#fff"/>`).join("")}</svg>`);
    const marksWide = await sharp(marks).composite([{ input: wide, left: 0, top: 0 }]).png().toBuffer();
    const near = await sharp(marksWide).extractChannel("alpha").blur(3).threshold(1).toBuffer();
    const keepMask = await sharp({ create: { width: W, height: H, channels: 3, background: "#ffffff" } }).joinChannel(near).png().toBuffer();
    const inside = await sharp(await sharp(pic).ensureAlpha().png().toBuffer()).composite([{ input: keepMask, blend: "dest-in" }]).png().toBuffer();
    void boxes;
    await sharp(img).composite([{ input: inside, left: 0, top: 0 }]).webp({ quality: 86 }).toFile(spec.out);
    console.log("written again", spec.out);
    return;
  }
  let img = await sharp(spec.src).extract({ left: cx, top: cy, width: cw, height: ch }).toBuffer();
  img = (await blurred(img, spec.blur ?? [], cw, ch)).img;
  const svg = await marksSvg(cw, ch);
  // sharp resizes before it composites, so mark first, then scale.
  const marked = await sharp(img).composite([{ input: svg, left: 0, top: 0 }]).png().toBuffer();
  await sharp(marked).resize(spec.width ?? 1000).webp({ quality: 86 }).toFile(spec.out);
  console.log("written", spec.out);
})();
