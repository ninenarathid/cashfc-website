// Extract silent tells at the guide's original timecodes from local VIDEO_ID.mp4 files.
// node scripts/guides/build-extreme-tells.mjs <directory> [ex7 ex6 ... ark]
// Rebuild a specific cut with CUT=ex7-129. No video or audio is shipped.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
import tools from "./tools/paths.cjs";

const [folder, ...only] = process.argv.slice(2);
if (!folder) throw Error("Give a folder with the silent source clips");
const root = "public/guides/tells";
const manifest = "lib/guides/extremeTells.json";
const output = only.length && existsSync(manifest) ? JSON.parse(readFileSync(manifest)) : {};
mkdirSync(root, { recursive: true });
// x, y, width, height as percentages. Exclude presenter and explanation panels.
const crops = {
  ark: {
    default: [12, 0, 62, 56],
    47: [13, 0, 69, 48],
    58: [18, 0, 78, 49],
    61: [12, 0, 77, 55],
    120: [4, 0, 86, 48],
    40: [15, 0, 68, 55],
    117: [8, 0, 85, 51],
    98: [13, 0, 83, 51],
    143: [18, 0, 54, 56],
    227: [0, 0, 64, 51],
    451: [30, 0, 43, 50],
    461: [16, 0, 58, 53],
    503: [11, 0, 52, 53],
    630: [0, 0, 79, 52],
  },
  ex1: {
    default: [14, 0, 62, 53],
    265: [17, 0, 77, 49],
    273: [10, 0, 80, 52],
    282: [17, 0, 76, 51],
    822: [27, 0, 60, 52],
    617: [1, 0, 86, 53],
    906: [9, 0, 79, 50],
    283: [20, 0, 71, 51],
    261: [15, 0, 63, 51],
    320: [22, 0, 43, 56],
    356: [13, 0, 52, 57],
    438: [11, 0, 69, 49],
    790: [8, 0, 68, 46],
    871: [0, 0, 93, 49],
    675: [13, 0, 77, 47],
    633: [7, 0, 84, 48],
  },
  ex2: {
    default: [20, 14, 58, 50],
    50: [22, 15, 48, 43],
    55: [23, 15, 47, 44],
    62: [23, 15, 47, 44],
    68: [23, 15, 47, 44],
    27: [23, 13, 55, 52],
    44: [28, 19, 41, 44],
    131: [6, 14, 83, 36],
    144: [24, 14, 54, 48],
    162: [18, 15, 62, 43],
    158: [18, 15, 58, 43],
    347: [22, 14, 72, 46],
    452: [17, 14, 67, 45],
    531: [23, 14, 57, 48],
    638: [21, 14, 56, 45],
    622: [17, 15, 65, 44],
    647: [11, 14, 62, 46],
    702: [18, 15, 72, 42],
  },
  ex3: {
    default: [15, 0, 50, 57],
    53: [16, 0, 82, 52],
    56: [23, 0, 75, 54],
    61: [3, 0, 83, 53],
    191: [1, 0, 68, 52],
    595: [13, 0, 54, 51],
    46: [22, 14, 68, 43],
    98: [24, 15, 56, 47],
    144: [4, 0, 74, 45],
    229: [3, 0, 59, 51],
    299: [16, 15, 66, 46],
    272: [8, 0, 65, 50],
    316: [4, 0, 66, 52],
    340: [18, 0, 52, 52],
    589: [17, 15, 68, 42],
    446: [9, 0, 59, 53],
    530: [8, 0, 66, 51],
    649: [19, 14, 77, 47],
    983: [17, 15, 78, 43],
    763: [1, 0, 94, 48],
    778: [22, 0, 64, 54],
  },
  ex4: {
    default: [16, 0, 48, 60],
    77: [7, 0, 67, 54],
    54: [8, 0, 64, 54],
    59: [9, 0, 64, 51],
    191: [28, 0, 37, 43],
    196: [25, 0, 39, 45],
    246: [31, 0, 60, 47],
    284: [4, 0, 64, 54],
    290: [21, 0, 69, 62],
    390: [12, 0, 70, 53],
    723: [26, 0, 43, 46],
    835: [12, 0, 51, 53],
    928: [24, 0, 48, 48],
    1095: [9, 0, 63, 51],
  },
  ex5: {
    default: [15, 0, 49, 58],
    649: [8, 0, 78, 54],
    221: [4, 0, 65, 52],
    68: [15, 0, 54, 56],
    79: [0, 0, 63, 56],
    116: [9, 0, 66, 55],
    109: [6, 0, 67, 51],
    188: [24, 0, 43, 46],
    148: [21, 0, 47, 48],
    180: [5, 0, 59, 54],
    274: [18, 0, 64, 51],
    490: [0, 0, 86, 51],
    498: [7, 0, 55, 53],
    765: [21, 0, 48, 47],
    576: [15, 0, 50, 46],
    621: [16, 0, 68, 48],
    704: [0, 0, 62, 54],
    716: [3, 0, 60, 50],
  },
  ex7: {
    default: [16, 0, 48, 62],
    134: [41, 29, 54, 21],
    178: [3, 0, 90, 50],
    310: [20, 0, 54, 50],
    313: [3, 0, 70, 50],
    175: [12, 0, 62, 49],
    129: [5, 0, 56, 57],
    132: [36, 0, 42, 48],
    190: [26, 0, 44, 48],
    193: [24, 0, 44, 51],
    208: [18, 0, 53, 57],
    245: [17, 0, 46, 62],
    271: [17, 0, 46, 56],
    290: [9, 0, 62, 54],
    302: [13, 0, 53, 57],
    364: [12, 0, 51, 54],
    385: [4, 0, 57, 54],
    538: [12, 0, 80, 45],
    553: [15, 0, 49, 55],
    576: [23, 0, 75, 51],
    639: [10, 0, 69, 50],
    779: [12, 0, 76, 49],
    786: [5, 0, 58, 57],
    781: [4, 0, 89, 46],
  },
  ex6: {
    default: [18, 0, 53, 51],
    68: [0, 0, 77, 51],
    71: [2, 11, 56, 48],
    93: [6, 0, 72, 49],
    95: [2, 10, 56, 49],
    691: [15, 0, 82, 48],
    757: [17, 0, 76, 47],
    108: [18, 0, 57, 50],
    28: [20, 0, 50, 48],
    48: [26, 0, 50, 44],
    84: [34, 0, 42, 54],
    152: [4, 0, 67, 52],
    208: [21, 0, 44, 56],
    457: [28, 0, 62, 51],
    600: [9, 0, 52, 56],
  },
};
// Some sources pause for a diagram at the still's original timestamp.
// Keep the reference stable while linking to the actual moving interval.
const starts = {
  "ark-47": 45.1,
  "ark-61": 59.4,
  "ex1-265": 263.6,
  "ex1-273": 271.3,
  "ex1-282": 281.6,
  "ex2-55": 53.4,
  "ex2-68": 66.7,
  "ex3-53": 51,
  "ex3-56": 54,
  "ex3-61": 59.5,
  "ex4-77": 75,
  "ex5-180": 171.1,
  "ex5-649": 647.2,
  "ex6-68": 67.45,
  "ex6-71": 69,
  "ex6-93": 91,
  "ex6-95": 94,
  "ex7-134": 133.1,
  "ex7-178": 174.7,
  "ex7-313": 311.3,
  "ex5-221": 218,
  "ark-274": 274,
  "ex2-44": 42.6,
  "ex3-589": 587.3,
  "ex3-98": 98,
  "ex4-981": 979.2,
  "ex5-148": 146,
  "ex6-208": 208,
  "ex6-440": 439.8,
  "ex7-132": 129.2,
  "ex7-159": 157,
  "ex1-283": 279.9,
  "ex1-871": 867.9,
  "ex3-272": 273.5,
  "ex3-446": 441.8,
  "ex3-530": 534.5,
  "ex4-1095": 1099,
  "ex4-1112": 1112.8,
  "ex4-246": 242.4,
  "ex4-59": 54.4,
  "ex4-607": 595,
  "ex4-723": 716,
  "ex4-835": 831.2,
  "ex5-116": 113,
  "ex5-576": 582,
  "ex5-79": 82,
  "ex6-84": 86.4,
  "ex7-538": 547.3,
};
const extras = {
  ex7: [134, 175, 178, 310, 313],
  ex6: [68, 71, 93, 95, 691, 757],
  ex5: [221, 649],
  ex4: [77],
  ex3: [53, 56, 61, 191, 595],
  ex2: [50, 55, 62, 68],
  ex1: [265, 273, 282, 822],
  ark: [47, 58, 61, 120],
};
const skip = {
  ex7: [321, 592, 620],
  ex6: [192, 380, 392],
  ex5: [42, 328, 350, 470],
  ex4: [1065],
  ex3: [97, 388],
  ex2: [84],
  ex1: [728, 231, 802, 926, 541],
  ark: [169, 191, 201, 322, 410, 517, 588],
};
for (const file of readdirSync("scripts/guides/data").filter((s) => /^(arkveld|ex[1-7]-)/.test(s))) {
  const key = file.slice(0, 3);
  if (only.length && !only.includes(key)) continue;
  const { steps } = JSON.parse(readFileSync("scripts/guides/data/" + file));
  const refs = steps.flatMap((s) => s.refs || []);
  const source = refs.find((r) => r.by === (key === "ex2" ? "Hamukatsu" : "Nukemaru"));
  for (const time of extras[key] ?? []) refs.push({ by: source.by, url: source.url.split("?")[0] + "?t=" + time });
  for (const ref of refs) {
    if (!ref.url) continue;
    const [, id, stamp] = ref.url.match(/^https:\/\/youtu\.be\/([\w-]+)\?t=(\d+)$/);
    const t = Number(stamp);
    if (skip[key].includes(t)) continue;
    if (!ref.by) throw Error("Uncredited " + ref.url);
    const name = key + "-" + t,
      path = join(root, name);
    const [x, y, w, h] = crops[key][t] ?? crops[key].default;
    const start = starts[name] ?? t - 1;
    if (!existsSync(path + ".gif") || !existsSync(path + ".webp") || process.env.CUT?.split(",").includes(name)) {
      const args = [
        "-loglevel",
        "error",
        "-y",
        "-ss",
        String(start),
        "-t",
        "3",
        "-i",
        join(folder, id + ".mp4"),
        "-an",
        "-sn",
        "-dn",
      ];
      const crop = `crop=iw*${w}/100:ih*${h}/100:iw*${x}/100:ih*${y}/100,scale=336:-2:flags=lanczos`;
      const vf = `[0:v]fps=8,${crop},split[a][b];[a]palettegen=max_colors=192[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`;
      execFileSync(tools.ffmpeg(), [...args, "-filter_complex", vf, "-loop", "0", path + ".gif"], {
        windowsHide: true,
      });
      execFileSync(
        tools.ffmpeg(),
        [...args, "-ss", "1", "-vf", crop, "-frames:v", "1", "-quality", "87", path + ".webp"],
        { windowsHide: true },
      );
    }
    const { width, height, pages } = await sharp(path + ".gif", { animated: true }).metadata();
    if (!pages || pages !== 24) throw Error("Incomplete clip " + name);
    output[name] = {
      ref: ref.url,
      by: ref.by,
      url: "https://youtu.be/" + id + "?t=" + Math.floor(start),
      width,
      height: height / pages,
    };
  }
  console.log("Built", key);
}
writeFileSync(
  manifest,
  "{\n" +
    Object.keys(output)
      .sort()
      .map((k) => '  "' + k + '": ' + JSON.stringify(output[k]))
      .join(",\n") +
    "\n}\n",
);
