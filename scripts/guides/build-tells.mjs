// Silent visual cues cut from the same credited source as each guide ref.
// Usage: node scripts/guides/build-tells.mjs <local folder with the video-only sections>
// Section filenames are VIDEO_ID-START.mp4 (-START omitted for a section from 0).
import { mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
import { join } from "node:path";
import tools from "./tools/paths.cjs";

const input = process.argv[2];
if (!input) throw new Error("Pass the folder containing the source sections");
const output = "public/guides/tells";
mkdirSync(output, { recursive: true });
// Cue, source ID, original reference time, section start, cue start, duration,
// rectangle as percentages of the original picture. Leave the HUD outside.
const cuts = [
  ["cyclonic-fire", "3-5oIvVo6p4", 6, 0, 10.2, 3.2, [20,0,47,58]],
  ["cyclonic-lightning", "3-5oIvVo6p4", 6, 46, 60.5, 2.9, [17,0,50,55], .3],
  ["axe", "9fMy4yJRNTM", 47, 40, 45.9, 3.1, [25,0,37,48], .81],
  ["scythe", "9fMy4yJRNTM", 248, 215, 245.5, 3.3, [30,0,41,47], .76],
  ["weapons", "9fMy4yJRNTM", 70, 40, 68.2, 3.4, [12,0,50,55]],
  ["cross", "9fMy4yJRNTM", 84, 40, 80.2, 3.1, [12,0,50,58], .9],
  ["lines", "9fMy4yJRNTM", 224, 215, 220.8, 3.3, [10,0,52,55], .44],
  ["limit-cut", "AMdtMyvbPNs", 1555, 0, 5.6, 4.1, [26,5,58,59], .74, "MpamLo6Jl_g"],
  ["wormhole", "3wtfeXognIY", 944, 936, 940.3, 3.7, [23,7,39,53], .64],
  ["void", "3wtfeXognIY", 966, 936, 961.9, 3.6, [21,8,41,50], .3],
  ["chase", "nmdYU_3REik", 410, 402, 410.4, 3.6, [25,0,58,47], .66],
  ["dice", "ASx7Ig8_bRA", 528, 520, 525.7, 3.6, [24,0,37,65]],
];
const cues = {};
// The key matches a guide reference. The clip can be from another POV.
const sources = {
  "3-5oIvVo6p4": "Nukemaru", "9fMy4yJRNTM": "Nukemaru", "3wtfeXognIY": "Nukemaru",
  "nmdYU_3REik": "Nukemaru", "ASx7Ig8_bRA": "Nukemaru", "AMdtMyvbPNs": "Nukemaru",
  MpamLo6Jl_g: "Fer",
};
for (const [name, ref, time, offset, start, duration, [x,y,w,h], poster = .62, id = ref] of cuts) {
  if (!sources[id]) throw new Error(`Missing video credit for ${id}`);
  const file = join(input, id + (offset || id !== ref ? "-" + offset : "") + ".mp4");
  const crop = `crop=iw*${w}/100:ih*${h}/100:iw*${x}/100:ih*${y}/100,scale='min(iw,404)':-2:flags=lanczos`;
  const args = ["-loglevel","error","-y","-ss",String(start-offset),"-i",file,"-an","-sn","-dn"];
  const target = join(output,name);
  if (!process.env.CUT || process.env.CUT.split(",").includes(name)) {
    execFileSync(tools.ffmpeg(), [...args,"-t",String(duration),"-filter_complex",
      `[0:v]fps=9,${crop},split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle`,
      "-loop","0",target+".gif"], {windowsHide:true});
    execFileSync(tools.ffmpeg(), [...args,"-ss",String(duration*poster),"-vf",crop,"-frames:v","1","-quality","88",target+".webp"], {windowsHide:true});
  }
  const { width, height } = await sharp(target+".webp").metadata();
  cues[name] = { ref: `https://youtu.be/${ref}?t=${time}`, by: sources[id], url: `https://youtu.be/${id}?t=${Math.floor(start)}`, width, height };
}
writeFileSync("lib/guides/tells.json", JSON.stringify(cues,null,2)+"\n");
