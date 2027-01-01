// Rebuild the reader's plan layers with the same renderer as the guide images.
// Run from the repository root: node scripts/guides/build-movement.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import sharp from "sharp";
import { prepareBosses, sceneSvg } from "./render.mjs";

const out = "public/guides/movement";
mkdirSync(out, { recursive: true });
const frames = {};
const load = slug => JSON.parse(readFileSync(`scripts/guides/data/${slug}.json`, "utf8"));

async function draw(slug, step, scene) {
  const fight = { guide: { slug }, defaults: load(slug).defaults, steps: [{ ...step, scene }] };
  await prepareBosses(fight);
  return sceneSvg(scene, fight.defaults, { slug, step }).svg;
}

async function layer(name, svg) {
  await sharp(Buffer.from(svg)).resize(820).webp({ quality: 91, smartSubsample: true }).toFile(`${out}/${name}.webp`);
}

// Keep the floor independent from the moving boss and the attack indicators.
for (const [slug, name] of [["fru", "Cyclonic Break"], ["m11s", "Raw Steel Trophy + Raw Steel"]]) {
  const step = load(slug).steps.find(s => s.mech === name);
  const scene = { ...step.scene, roles: {}, waymarks: null, shapes: [] };
  const svg = await draw(slug, step, scene);
  const [boss] = svg.matchAll(/<image href="data:image\/png;base64,([^"]+)"/g);
  writeFileSync(`${out}/${slug}-boss.png`, Buffer.from(boss[1], "base64"));
  const floor = { ...scene, boss: null, shapes: slug === "fru" ? step.scene.shapes : [] };
  await layer(slug, await draw(slug, step, floor));
}

// Number badges are dot/ring/text triples. Keep their actual locations and
// draw everything else (including the boss sprites and attack geometry) as-is.
async function numbers(slug, key, steps) {
  frames[key] = [];
  for (const [i, step] of steps.entries()) {
    const shapes = [...step.scene.shapes];
    const points = Array(8).fill(null);
    for (let k = shapes.length - 1; k >= 2; k--) {
      const mark = shapes[k];
      if (mark.t !== "text" || !/^[1-8]$/.test(mark.s) || mark.size >= 6 ||
          shapes[k-1].t !== "ring" || !["dot", "circle"].includes(shapes[k-2].t)) continue;
      points[Number(mark.s)-1] = shapes[k-2].at;
      shapes.splice(k-2, 3);
      k -= 2;
    }
    if (points.some(p => !p)) throw new Error(`Incomplete number assignments: ${step.name}`);
    const scene = { ...step.scene, shapes };
    if (key === "1211" || key === "1256") {
      const hit = shapes.find(s => s.t === "cone");
      if (hit) scene.boss = [...hit.at, "cruise-chaser"];
    }
    await layer(`${key}-${i}`, await draw(slug, step, scene));
    frames[key].push(points);
  }
}

const tea = load("tea").steps;
for (const plan of ["1211", "1256"]) {
  const steps = tea.filter(s => s.mech === "Limit Cut" && s.plan?.startsWith(plan));
  await numbers("tea", plan, steps.slice(1));
}
await numbers("tea", "wormhole", tea.filter(s => s.mech === "Wormhole Formation").slice(1,11));
const ark = load("arkveld").steps.filter(s => s.mech === "Clamorous Chase");
await numbers("arkveld", "chase", ark.slice(0,7));
// The written guide gives both openers and illustrates the clockwise hits.
// Mirror the positions and attack, leaving the actual A/B/C/D markers fixed.
const mirror = ([x, y]) => [102 - x, y];
await numbers("arkveld", "reverse", ark.slice(2,6).map(step => ({
  ...step, scene: { ...step.scene, boss: mirror(step.scene.boss),
    shapes: step.scene.shapes.map((s, i) => i < 4 ? s : {
      ...s, at: s.at && mirror(s.at), from: s.from && mirror(s.from),
      to: s.to && mirror(s.to), rot: s.rot && -s.rot,
    }),
  },
})));
// The call is the first landing marker and the direction for players.
// Rotate the example around the arena, keeping every waymark stationary.
const dice = load("dmu").steps.find(s => s.mech === "Ultima Blaster" && s.name.includes("ลูกเต๋า"));
await numbers("dmu", "blaster", Array.from({ length: 16 }, (_, i) => {
  const [cx, cy] = dice.scene.arena.at;
  const rot = (i % 8) * 45, dir = i < 8 ? 1 : -1;
  const cos = Math.cos(rot*Math.PI/180), sin = Math.sin(rot*Math.PI/180);
  const rotate = ([x,y,...rest]) => [
    +(cx + (x-cx)*cos - dir*(y-cy)*sin).toFixed(2),
    +(cy + (x-cx)*sin + dir*(y-cy)*cos).toFixed(2), ...rest,
  ];
  return { ...dice, scene: { ...dice.scene, boss: dice.scene.boss.map(rotate),
    shapes: dice.scene.shapes.map(s => ({
      ...s, at: s.at && rotate(s.at), from: s.from && rotate(s.from),
      to: s.to && rotate(s.to), rot: s.rot === undefined ? undefined : rot + dir*s.rot,
    })),
  }};
}));
writeFileSync("lib/guides/numberSpots.json", JSON.stringify(frames).replaceAll("]],[[", "]],\n[[") + "\n");
