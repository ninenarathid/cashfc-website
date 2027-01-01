// Build silent raid cues from local video-only files named VIDEO_ID.mp4.
// Preview candidates in the work folder, then publish only the reviewed keys.
// node scripts/guides/build-raid-tells.mjs <folder> [--preview] [slug ...]
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
import tools from "./tools/paths.cjs";

const [folder, ...args] = process.argv.slice(2);
if (!folder) throw Error("Pass the video-only source folder");
const preview = args.includes("--preview");
const slugs = args.filter(s => !s.startsWith("--"));
const read = path => JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
const selected = preview ? {} : read("scripts/guides/raid-cuts.json");
const data = "scripts/guides/data";
const cache = join(folder, preview ? "cuts" : "reviewed");
const local = {
  "bY5QzWSGGrc": "cod-chaotic/vid/nuke", "Txqnv1oBHG4": "m1s/vid/Txqnv1oBHG4", "zNQCr7QBUEw": "m1s/vid/zNQCr7QBUEw",
  "p9tE-x0XEC4": "m2s/vid/p9tE-x0XEC4", "G2NcWfpGNt0": "m2s/vid/G2NcWfpGNt0", "zZDu5NY7DIo": "m3s/vid/nuke",
  "mGBQuI-ifS8": "m3s/vid/ham", "gl4BNKLr3rk": "m4s/vid/n1", "vFh4YWxUVrE": "m4s/vid/n2",
};
mkdirSync(cache, { recursive: true });
const output = {};
// Additional moments in the same credited videos. Use a separate reference
// for each cue so a change of condition also changes the lightbox and credit.
const extra = {
  m11s: [
    { key: "m11s-bait", source: 7, start: 158, crop: [455, 211, 734, 430] },
    { key: "m11s-stack", source: 7, start: 190.9, crop: [392, 117, 805, 515] },
  ],
  m3s: [
    { key: "m3s-cones", source: 2, start: 98.1, crop: [595, 80, 843, 437] },
  ],
};
const used = new Set(Object.values(read("lib/guides/tells.json")).map(c => c.ref));
for (const file of readdirSync(data).sort()) {
  const slug = file.replace(/\.json$/, "");
  if (!file.endsWith(".json") || /^(arkveld|ex\d)/.test(slug) || (slugs.length && !slugs.includes(slug))) continue;
  const dir = "scripts/guides/builders/" + slug;
  const specs = readdirSync(dir, { recursive: true })
    .filter(f => f.includes("specs") && f.endsWith(".json"))
    .map(f => read(join(dir, f)));
  const refs = read(join(data, file)).steps.flatMap(s => s.refs || []);
  const cuts = refs.flatMap((ref, i) => preview || selected[slug]?.includes(i + 1)
    ? [{ ref, key: slug + "-" + (i + 1) }] : []);
  if (!preview) {
    for (const cue of extra[slug] ?? []) {
      const source = refs[cue.source - 1];
      cuts.push({ ...cue, ref: { ...source, url: source.url.replace(/\d+$/, String(Math.floor(cue.start))) } });
    }
  }
  for (const { key, ref: r, start: at, crop: frame } of cuts) {
    if (!r.by || !r.url || used.has(r.url)) continue;
    const [, id, time] = r.url.match(/^https:\/\/youtu\.be\/([\w-]+)\?t=(\d+)$/);
    const source = join(folder, id + ".mp4");
    const src = local[id] && !existsSync(source) ? join(folder, "local", local[id] + ".mp4") : source;
    if (preview && !existsSync(src)) continue;
    const spec = specs.find(s => s.out?.endsWith(r.src));
    let [x, y, w, h] = frame ?? spec.crop;
    // The original stills use a blur mask over the party list. Frame
    // the moving action above or beside that overlay, in source pixels.
    const bounds = {
      m1s: [1150, 470], m2s: [1150, 470], m3s: [1140, 470], m4s: [1160, 475],
      m5s: [1170, 488], m6s: [1290, 555], m7s: [1190, 503], m8s: [1140, 482],
      m9s: [1160, 490], m10s: [1150, 488], m11s: [1160, 480],
      "m12s-1": [1160, 470], "m12s-2": [1160, 470], "cod-chaotic": [1150, 490],
      dmu: [785, 305], tea: [760, 360], fru: [1180, 445], top: [1180, 510],
      dsr: [1150, 475], uwu: [1210, 575], ucob: [1210, 505],
      "merchants-tale": [1220, 450],
    };
    if (!preview && !frame) {
      const [right, bottom] = bounds[slug] ?? [x + w, y + h * 0.74];
      w = Math.min(w, Math.max(right - x, w * 0.67));
      h = Math.min(h, Math.max(bottom - y, h * 0.64));
      if (key === "m10s-8") [x, y, w, h] = [540, 0, 665, 434];
      if (key === "m11s-7") [x, y, w, h] = [380, 100, 810, 522];
      if (slug === "m6s") [x, y, w, h] = [205, 210, 1105, 461];
      if (slug === "uwu") [x, y, w, h] = [267, 192, 1050, 590];
      if (key === "uwu-2") [x, y, w, h] = [76, 112, 1235, 615];
      if (slug === "ucob") [x, y, w, h] = [257, 125, 935, 556];
    }
    const width = ["dmu", "tea"].includes(slug) ? 1280 : 1920;
    // Preserve the authored framing. Using width for both axes also handles
    // ultrawide video and guides authored against a higher-resolution copy.
    const crop = `crop=iw*${w}/${width}:iw*${h}/${width}:iw*${x}/${width}:iw*${y}/${width},scale=304:-2:flags=lanczos`;
    const adjusted = { "m10s-8": 212.1, "m11s-7": 161.8 };
    const start = at ?? (!preview ? adjusted[key] : undefined) ?? Math.max(0, Number(time) - 1.2);
    const dest = join(cache, key);
    if (!existsSync(dest + ".gif") || !existsSync(dest + ".webp")) {
      const args = ["-loglevel", "error", "-threads", "3", "-y", "-ss", String(start), "-t", "3", "-i", src, "-an", "-sn", "-dn"];
      const filters = `[0:v]fps=8,${crop},split[a][b];[a]palettegen=max_colors=160[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`;
      try {
        execFileSync(tools.ffmpeg(), [...args, "-filter_complex", filters, "-loop", "0", dest + ".gif"], { windowsHide: true });
        execFileSync(tools.ffmpeg(), [...args, "-ss", "1.2", "-vf", crop, "-frames:v", "1", "-quality", "88", dest + ".webp"], { windowsHide: true });
      } catch (e) {
        if (!preview) throw e;
        console.warn(key, "cut failed");
        continue;
      }
    }
    const meta = await sharp(dest + ".gif", { animated: true }).metadata();
    if (meta.pages !== 24) {
      if (!preview) throw Error("Short clip " + key);
      continue;
    }
    used.add(r.url);
    output[key] = { ref: r.url, by: r.by, url: "https://youtu.be/" + id + "?t=" + Math.floor(start), width: meta.width, height: meta.height / meta.pages };
    if (!preview) {
      for (const ext of [".webp", ".gif"]) copyFileSync(dest + ext, "public/guides/tells/" + key + ext);
      // Only this comparison frame shows two orbs. Isolate the left
      // example and keep it as a still instead of looping a frozen image.
      if (key === "m10s-8") {
        execFileSync(tools.ffmpeg(), ["-loglevel", "error", "-y", "-ss", "216", "-i", src, "-an",
          "-vf", "crop=iw*648/1920:iw*372/1920:iw*305/1920:iw*108/1920,scale=388:-2",
          "-frames:v", "1", "-quality", "92", "public/guides/tells/m10s-two.webp"], { windowsHide: true });
      }
    }
  }
  console.log(slug, Object.keys(output).length);
}
if (!preview && !slugs.length) {
  const expected = Object.values(selected).flat().length + Object.values(extra).flat().length;
  if (expected !== Object.keys(output).length) throw Error("Expected " + expected + " cuts");
  writeFileSync("lib/guides/raidTells.json", JSON.stringify(output, null, 2) + "\n");
}
