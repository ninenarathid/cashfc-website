// usage: node bbox.cjs img... -> bounding box (in % of the width/height) of the pixels that are not white
const sharp = require("sharp");
(async () => {
  for (const f of process.argv.slice(2)) {
    const { data, info } = await sharp(f).flatten({ background: "#fff" }).raw().toBuffer({ resolveWithObject: true });
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * info.channels;
      if (data[i] < 235 || data[i + 1] < 235 || data[i + 2] < 235) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    const P = (v, d) => (100 * v / d).toFixed(1);
    console.log(f, `x ${P(x0, info.width)}-${P(x1 + 1, info.width)} y ${P(y0, info.height)}-${P(y1 + 1, info.height)}`, `centre ${P((x0 + x1 + 1) / 2, info.width)},${P((y0 + y1 + 1) / 2, info.height)} r ${P((x1 + 1 - x0) / 2, info.width)}/${P((y1 + 1 - y0) / 2, info.height)}`);
  }
})();
