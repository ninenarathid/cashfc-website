// usage: node preblur.cjs <src.png> <out.png> x,y,w,h ... -> a copy with every box smeared hard
// (Lucrezia's titles and boxes are large bold Japanese: annotate-frame's own blur leaves them readable,
// so frames.py smears the boxes here first and annotate-frame blurs them again)
const sharp = require("sharp");
const [src, out, ...boxes] = process.argv.slice(2);
(async () => {
  const meta = await sharp(src).metadata();
  const comps = [];
  for (const b of boxes) {
    let [x, y, w, h] = b.split(",").map(Number);
    x = Math.max(0, x); y = Math.max(0, y);
    w = Math.min(w, meta.width - x); h = Math.min(h, meta.height - y);
    if (w < 4 || h < 4) continue;
    // sharp keeps only the last resize of a pipeline: shrink and grow in two
    const small = await sharp(src).extract({ left: x, top: y, width: w, height: h })
      .resize(Math.max(2, Math.round(w / 24)), Math.max(2, Math.round(h / 24)), { kernel: "cubic" }).toBuffer();
    const piece = await sharp(small).resize(w, h, { kernel: "cubic" }).blur(6).toBuffer();
    comps.push({ input: piece, left: x, top: y });
  }
  await sharp(src).composite(comps).png().toFile(out);
  console.log("smeared", comps.length, out);
})();
