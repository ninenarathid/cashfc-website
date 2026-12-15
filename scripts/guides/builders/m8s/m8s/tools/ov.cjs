// usage: node ov.cjs <video> <out.png> <from-s> <to-s> <every-s> [cols] [w] -> small frames tiled with their times (for finding moments)
const { execFileSync } = require("child_process");
const sharp = require("sharp");
const FF = "scripts/guides/.work/ffm/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe";
const [video, out, a, b, every, colsA = 5, wA = 480] = process.argv.slice(2);
const cols = +colsA, W = +wA, H = Math.round(W * 9 / 16), T = 20;
(async () => {
  const comps = []; let i = 0;
  for (let t = +a; t <= +b; t += +every, i++) {
    const buf = execFileSync(FF, ["-loglevel", "error", "-ss", String(t), "-i", video, "-frames:v", "1", "-vf", `scale=${W}:-1`, "-f", "image2pipe", "-vcodec", "png", "-"], { maxBuffer: 1 << 26 });
    const x = (i % cols) * (W + 4), y = Math.floor(i / cols) * (H + T + 4);
    comps.push({ input: Buffer.from(`<svg width="${W}" height="${T}"><rect width="100%" height="100%" fill="#000"/><text x="6" y="15" fill="#ffd23f" font-size="15" font-family="Arial">t=${t} (${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")})</text></svg>`), left: x, top: y });
    comps.push({ input: buf, left: x, top: y + T });
  }
  const rows = Math.ceil(i / cols);
  await sharp({ create: { width: cols * (W + 4), height: rows * (H + T + 4), channels: 3, background: "#222" } }).composite(comps).png().toFile(out);
  console.log(out, i, "frames");
})();
