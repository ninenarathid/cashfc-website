// Run from the repo root with node scripts/guides/build-raid-plans.mjs.
// These are one-based guide steps. Keep alternate assignments and examples
// on separate tracks. Never play two mutually exclusive solutions in sequence.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { prepareBosses, sceneSvg } from "./render.mjs";

const span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const pairs = (start, a, b) => ({ "จับคู่|Pairs": [...start, a], "แยกยืน|Spread": [...start, b] });
const guides = {
  m1s: {
    2: span(2,6),
    17: { "Double Swipe": [19,20,21,22], "Quadruple Swipe": [19,20,21,23] },
    32: span(33,36), 49: span(50,53), 58: span(58,60),
  },
  m2s: { 3: pairs([3,4],6,5), 7: pairs([7,8],10,9), 24: span(24,29), 30: span(30,32), 45: span(45,48) },
  m3s: {
    5: pairs([5],6,7), 8: pairs([8],9,10),
    11: { "เหนือ–ใต้|N / S": [11,13,14], "ตะวันตก–ออก|W / E": [12,13,14] },
    18: pairs([18],19,20), 21: pairs([21],22,23), 37: pairs(span(37,40),41,42),
  },
  m4s: { 13: span(13,16), 17: span(17,20), 51: span(51,54), 59: span(59,62) },
  m5s: { 4: { "A-side": [4,5,6], "B-side": [4,5,7] }, 24: [24,25], 26: [26,27], 39: span(39,42) },
  m6s: {
    17: [17,18], 19: [21,22,23], 36: span(36,39), 41: span(41,43), 45: span(45,49),
    53: { "ไฟ · 4:4|Fire · 4:4": [53,54], "สายฟ้า · แยก|Lightning · Spread": [55,56] },
    63: span(63,69), 70: span(70,73),
  },
  m7s: {
    8: { "แบบ 1|Pattern 1": [10,11,12], "แบบ 2|Pattern 2": [17,18] },
    54: { "Melee · Marker": span(54,63), "Melee · ไล่วง|Melee · Bait": [...span(54,61),67,68] },
  },
  m8s: {
    8: { Revolutionary: [8,9], Eminent: [10,11] },
    14: { "T/H ก่อน|T/H first": [14,15,16,17,19,20,21,22,23], "DPS ก่อน|DPS first": [14,15,18,19,20,21,22,23] },
    64: span(64,67), 72: span(72,75),
    77: { "ST ก่อน|ST first": span(77,86), "MT ก่อน|MT first": span(88,96) },
  },
  m9s: {
    5: { "แนวตั้ง|Vertical": [5,9,10,11], "แนวนอน|Horizontal": [6,9,10,11], "ทแยง 1|Diagonal 1": [7,9,10,11], "ทแยง 2|Diagonal 2": [8,9,10,11] },
    20: span(20,24),
  },
  m10s: {
    3: span(3,8), 9: span(9,14),
    16: { "8 · Spread": [16,17], "2 · 4:4": [16,18] },
    54: { Double: [54,55,56,58,59,60,61], Reverse: [54,55,56,57,59,60,61] },
    66: span(66,70),
  },
  m11s: {
    11: { "Spread → Stack": [11,12,13,15,16,17,18], "Stack → Spread": [11,12,14,15,16,17,19] },
    23: span(23,30), 37: span(38,43),
    60: { "Four-way · 2": span(60,66), "Two-way · 4:4": [...span(60,65),67] },
  },
  "m12s-1": {
    3: span(3,9), 11: span(11,13), 18: span(20,28),
    30: { "X": [32,33], "+": [36,37] },
  },
  "m12s-2": { 4: span(5,9), 15: span(15,18), 48: span(57,61) },
  "cod-chaotic": {
    32: { "ตามเข็ม|Clockwise": [32,33,34], "ทวนเข็ม|Counterclockwise": [35,36,37] },
    49: [49,50],
  },
  dmu: { 5: [5,6], 89: span(89,92) },
  dsr: {
    11: span(12,17),
    42: { "แบบ 1|Pattern 1": span(42,45), "แบบ 2|Pattern 2": span(46,50), "แบบ 3|Pattern 3": span(51,55) },
    80: span(81,86), 87: span(87,91),
    115: { "Tank buster": [115,117,118], "Tank stack": [115,117,119] },
  },
  fru: { 11: span(11,16), 22: span(22,31), 65: { "1 · Pairs": span(65,68), "4 · Spread": [65,66,67,69] }, 85: span(85,91) },
  top: {
    4: span(5,13), 26: span(26,28), 43: span(44,49), 82: span(82,92), 165: span(165,167),
    187: { "D3 · Flare": span(187,194), "D3 · ไม่มี Flare|D3 · No flare": [...span(187,193),195] },
  },
  uwu: { 6: span(6,12), 13: span(13,19), 20: span(20,23), 35: span(35,37), 61: span(61,64), 80: span(81,83), 141: span(141,145) },
  ucob: {
    36: span(36,38), 73: span(74,78),
    96: { "Nael ซ้าย|Nael left": [96,97], "Nael กลาง|Nael center": [96,98], "Nael ขวา|Nael right": [96,99] },
    102: span(102,105), 114: span(114,117), 153: span(153,155),
  },
  tea: { 5: span(6,10), 11: span(12,15), 16: span(16,23), 58: span(58,60) },
  "merchants-tale": { 5: span(6,13), 14: span(15,17), 18: span(19,23), 44: span(45,47), 77: span(78,81), 117: span(118,123) },
  "sildihn-savage": {
    21: span(21,29), 45: span(46,50),
    62: { "1 + 2": [63,64], "1 + 3": [65,66], "2 + 3": [67,68] },
    71: { "Stack ทีหลัง|Stack last": span(72,76), "Stack ก่อน|Stack first": span(77,79) },
    112: span(112,124),
  },
  "rokkon-savage": {
    9: { "1 · แบบ 1|1 · Pattern 1": [11,12], "1 · แบบ 2|1 · Pattern 2": [14,15], "2 ครั้ง|2 casts": [17,18], "3 ครั้ง|3 casts": [20,21,22] },
    31: { "Donut ก่อน|Donut first": [32,33], "วงกลมก่อน|Circle first": [34,35] },
    44: { "แตกตัว|Split": [46,47], "ขยาย|Expand": [48,49] },
    71: span(72,78), 95: span(97,105), 106: span(108,113), 115: span(120,124),
  },
  "aloalo-savage": {
    20: { "Stack ก่อน|Stack first": span(21,24), "Spread ก่อน|Spread first": span(25,28) },
    29: { "Round → Ring": span(30,32), "Ring → Round": span(33,35) },
    37: span(41,47), 74: span(75,81), 87: span(88,93), 94: span(95,100), 116: span(119,121), 139: span(140,144),
  },
};

const index = {}, chapters = {};
for (const [slug, routes] of Object.entries(guides)) {
  const data = JSON.parse(readFileSync("scripts/guides/data/" + slug + ".json"));
  const dir = "public/guides/movement/" + slug;
  mkdirSync(dir, { recursive: true });
  const layers = {}, lessons = {};
  index[slug] = {};
  for (const [first, route] of Object.entries(routes)) {
    const s = data.steps[first - 1];
    const tracks = Array.isArray(route) ? { "": route } : route;
    const ids = [...new Set(Object.values(tracks).flat())];
    index[slug][first] = { mech: s.mech, ids };
    lessons[first] = Object.entries(tracks).map(([label, ids]) => ({ label, frames: ids.map(id => ({ id })) }));
    for (const n of ids) {
      const row = data.steps[n - 1], scene = row.scene;
      if (row.plan || row.mech !== s.mech || row.phase !== s.phase || !scene) throw Error(slug + " invalid step " + n);
      const [w,h] = scene.frame ?? data.defaults.frame ?? [4,3];
      const party = slug === "cod-chaotic";
      let spots = party ? {} : scene.roles ?? {};
      // The first M2S pages show the safe region only. Keep each pair on
      // its assigned side while moving in from Twist or out for Beeline.
      if (slug === "m2s" && [3,4,7,8].includes(n)) {
        const twist = n < 7;
        const positions = data.steps[twist ? 4 : 8].scene.roles;
        spots = Object.fromEntries(Object.entries(positions).map(([seat, [x, y]]) =>
          [seat, [twist ? 50 + (x - 50) * 0.3 : x < 50 ? 22 : 78, 50 + (y - 50) * 0.33]],
        ));
      }
      if (Object.values(spots).some(p => Array.isArray(p[0]))) throw Error(slug + " ambiguous seat " + n);
      layers[n] = { n, aspect: +(h / w).toFixed(4), spots, party: party || undefined };
    }
  }
  const steps = Object.keys(layers).map(n => data.steps[n - 1]);
  await prepareBosses({ ...data, steps });
  for (const [i, n] of Object.keys(layers).entries()) {
    const step = steps[i];
    const { svg } = sceneSvg({ ...step.scene, roles: {} }, data.defaults, { slug, step });
    await sharp(Buffer.from(svg)).resize(800).webp({ quality: 88 }).toFile(dir + "/" + n + ".webp");
  }
  chapters[slug] = { layers, lessons };
  console.log(slug, Object.keys(lessons).length, steps.length);
}
for (const [name, data] of Object.entries({ raidIndex: index, raidPlans: chapters })) {
  writeFileSync("lib/guides/" + name + ".json", JSON.stringify(data).replaceAll('},"', '},\n"') + "\n");
}
