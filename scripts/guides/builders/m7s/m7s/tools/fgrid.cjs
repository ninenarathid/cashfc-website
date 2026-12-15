// usage: node fgrid.cjs out.png frame.png [x y w h] -> a 1920x1080 frame (or a crop of it) with a 50 px grid in FRAME coords, 1600 wide
const sharp = require("sharp");
const [out, src, x = 0, y = 0, w = 1920, h = 1080] = process.argv.slice(2).map((v, i) => (i < 2 ? v : +v));
(async () => {
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">`;
  for (let gx = Math.ceil(x / 50) * 50; gx < x + w; gx += 50) svg += `<line x1="${gx - x}" y1="0" x2="${gx - x}" y2="${h}" stroke="${gx % 100 ? "#0ff" : "#ff0"}" stroke-opacity="${gx % 100 ? 0.25 : 0.55}" stroke-width="1"/>` + (gx % 100 ? "" : `<text x="${gx - x + 2}" y="14" font-size="14" fill="#ff0" font-family="Arial">${gx}</text>`);
  for (let gy = Math.ceil(y / 50) * 50; gy < y + h; gy += 50) svg += `<line x1="0" y1="${gy - y}" x2="${w}" y2="${gy - y}" stroke="${gy % 100 ? "#0ff" : "#ff0"}" stroke-opacity="${gy % 100 ? 0.25 : 0.55}" stroke-width="1"/>` + (gy % 100 ? "" : `<text x="2" y="${gy - y - 2}" font-size="14" fill="#ff0" font-family="Arial">${gy}</text>`);
  svg += "</svg>";
  const b = await sharp(src).extract({ left: x, top: y, width: w, height: h }).composite([{ input: Buffer.from(svg), left: 0, top: 0 }]).png().toBuffer();
  await sharp(b).resize(Math.min(1600, w)).png().toFile(out);
  console.log(out);
})();
