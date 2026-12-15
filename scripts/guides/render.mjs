#!/usr/bin/env node
/*
 * Draws a guide's pictures from scenes written as data.
 *
 *   node scripts/guides/render.mjs <fight.json> [--only <step index>] [--out <dir>]
 *
 * The owner, 2026-11-25: the Extreme guides follow game8's plans, but the
 * pictures are our own, drawn again to match game8's — the same arena, the
 * same waymarks, the same places for every role. game8's diagrams are their
 * own work and may not be copied; a plan (who stands where, what goes off
 * where) is a fact about the fight, and this draws that fact in our style
 * with the game's own role and waymark icons (public/guides/icons).
 *
 * A scene is in percent of its frame: x 0–100 from the left, y 0–100 from the
 * top, sizes in percent of the frame's width. Every role's position is also
 * the spot the page lights up for that role, so a scene written once gives
 * both the picture and the eight spotlights.
 *
 * The format is in scripts/guides/README.md.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "../..");
const require = createRequire(import.meta.url);
const sharp = require(join(repo, "node_modules/sharp"));

const W = 1200; // drawn width; height follows the frame

const COLOR = {
  orange: "#ff9b3d", red: "#ff4d4d", blue: "#4da3ff", purple: "#b46cff", yellow: "#ffd84d",
  green: "#5fd36b", white: "#ffffff", grey: "#9a9a9a", black: "#111111", cyan: "#4de1ff",
  pink: "#ff6fb3",
};
const col = (c, fallback = "orange") => COLOR[c ?? fallback] ?? c ?? COLOR[fallback];

const SEATS = ["MT", "ST", "H1", "H2", "D1", "D2", "D3", "D4"];
const SEAT_BADGE = { MT: "#3a62c2", ST: "#3a62c2", H1: "#2f7d3b", H2: "#2f7d3b", D1: "#c2453c", D2: "#c2453c", D3: "#c2453c", D4: "#c2453c" };
const WAYMARKS = ["A", "B", "C", "D", "1", "2", "3", "4"];

const icons = {};
function icon(name) {
  if (icons[name]) return icons[name];
  const file = join(repo, "public/guides/icons", `${name}.png`);
  if (!existsSync(file)) throw new Error(`no icon ${name}`);
  icons[name] = `data:image/png;base64,${readFileSync(file).toString("base64")}`;
  return icons[name];
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Points of a list: one [x,y] or several. */
const pts = (v) => (v == null ? [] : Array.isArray(v[0]) ? v : [v]);

/*
 * A boss point may say more after its name: `[x, y, "omega-m", { "size": 6.5, "o": 0.5 }]`.
 * `size` is that one boss's size (in place of the scene's bossSize), for a
 * clone drawn smaller than the boss beside it; `o` draws it half seen, for
 * the pair that is not the one to read.
 */
const pointOpts = (b) => (b[3] && typeof b[3] === "object" ? b[3] : {});
const bossPct = (b, scene, defaults) => Number(pointOpts(b).size ?? scene.bossSize ?? defaults.bossSize ?? 9);

/*
 * The bosses on the maps (the owner, 2026-12-14: "เอา icon ... ไปช่วยอธิบายในแต่ละแผน
 * แทนที่รูปม่วงๆนี้ ถ้าท่าไหนต้องดูบอสหลายตัว ใช้รูปแยกได้จะดีมาก"): the pixel sprite
 * the page shows beside the phase, standing still (its first frame), where the
 * purple badge stood.
 *
 * Who stands at a point: the point's own third value (`[x, y, "nael"]`), or
 * else the one boss of the step's phase, read from the table the page reads
 * (lib/guides/boss-phases.json, as bossesOf in lib/guides/bosses.ts). A
 * point that is neither, or says "add" (an enemy with no sprite of its own),
 * keeps the badge: a wrong boss on a map is worse than the plain mark. "?" says
 * the same where the guide does not say which boss stands there.
 */
const BOSS_PHASES = JSON.parse(readFileSync(join(repo, "lib/guides/boss-phases.json"), "utf8"));
const BOSS_ART = JSON.parse(readFileSync(join(repo, "lib/guides/boss-art.json"), "utf8"));
/*
 * The things in the arena to watch that are not bosses (the owner, 2026-12-15:
 * "ของที่ต้องสังเกตนอกจากบอส เช่นดวงตา ... มังกรเล็กใน DSR รูปปั้นเทพ DMU"): a
 * shape `{ "t": "art", "id": "top-optical-unit", "at": [x, y], "size": 7 }`,
 * one still each, drawn where it stands (it never steps aside: where it is,
 * and which way it looks, is the mechanic). `size` is its longer side in
 * percent of the width; `flip` mirrors it; `o` draws it half seen; `shadow: 0`
 * leaves out the shadow under a thing that floats. A boss's sprite may be
 * named too, for a clone that stands still.
 */
// Only these pictures are drawn into: the page never shows them, so they stay
// out of public/ (scripts/guides/field/, cut by build-guide-field.mjs).
const FIELD_ART = JSON.parse(readFileSync(join(repo, "scripts/guides/field-art.json"), "utf8"));
const artOf = (id) => FIELD_ART[id] ?? BOSS_ART[id];
const artSide = (s) => Math.max(8, Math.round((Number(s.size ?? 6) / 100) * W));
const PHASE = /^\s*P(\d{1,2})\b[\s:.\-–—]*/i;
const PREP = /เตรียมตัว|^\s*prep/i;
const NOBODY = /overview|trash|^setup$|เตรียมตัว/i;

/** The bosses of a step's phase, as the page finds them for its heading. */
export function phaseBosses(slug, step) {
  const map = BOSS_PHASES[slug];
  if (!map || !step) return [];
  const th = step.phase ?? "", en = step.en?.phase ?? null;
  const m = PHASE.exec(th) ?? (en ? PHASE.exec(en) : null);
  const strip = (s) => (m ? s.replace(PHASE, "").trim() || s.trim() : s.trim());
  const name = strip(en ?? th).toLowerCase();
  const tag = m ? `p${m[1]}` : "";
  const prep = !m && (PREP.test(th) || (en != null && PREP.test(en)));
  const ids = map[[tag, name].filter(Boolean).join(" ")] ?? (tag ? map[tag] : undefined)
    ?? (prep || NOBODY.test(name) || NOBODY.test(th) ? undefined : map["*"]);
  return (ids ?? []).filter((id) => BOSS_ART[id]);
}

/** Who stands at one boss point of a step, or null for the plain badge. */
export function bossAt(point, slug, step) {
  const own = point[2];
  // (a field picture may stand at a boss point too: Omega-M with his shield, drawn as the boss is)
  if (typeof own === "string") return artOf(own) ? own : null;
  const ids = phaseBosses(slug, step);
  return ids.length === 1 ? ids[0] : null;
}

/*
 * A sprite's first frame, cut to its drawn pixels and drawn so its longer side
 * is a little more than the badge it replaces, whatever its own size: made
 * bigger by a whole number first (nearest neighbour, each pixel a square
 * block), then brought down smoothly to that size. Whole numbers alone made
 * one boss twice the next (a sprite 77 pixels tall stayed 77, one 61 tall
 * went to 122), and these pictures are always shown smaller than they are
 * drawn, so the page smooths them anyway; the same rule as BossSprite below
 * its own size.
 *
 * On a dark floor a sprite gets a thin light rim, or a dark boss (Omega,
 * Twintania, Nidhogg) is lost in it; on a light floor its own dark outline is
 * enough.
 *
 * Made before drawing (sharp is async; the SVG is written synchronously), for
 * the sizes and floors a fight asks for.
 */
const stills = new Map(); // `${id}@${size}@${rim}` → { uri, w, h }
const trims = new Map(); // id → { data, w, h, box }

async function trimmed(id) {
  if (trims.has(id)) return trims.get(id);
  const a = artOf(id);
  const file = FIELD_ART[id] ? join(repo, a.src) : join(repo, "public", a.src.replace(/^\//, ""));
  const { data, info } = await sharp(file).extract({ left: 0, top: 0, width: a.w, height: a.h })
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = a.w, y0 = a.h, x1 = -1, y1 = -1;
  for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
    if (data[(y * a.w + x) * 4 + 3] === 0) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  const t = { data, w: info.width, h: info.height, box: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } };
  trims.set(id, t);
  return t;
}

/** How much of a boss the party's badges may hide before it steps aside. */
const BOSS_HIDDEN = Number(process.env.BOSS_HIDDEN ?? 0.3);

/** How long a sprite's longer side is drawn, for a badge of `px`. */
const bossSide = (px) => Math.round(px * 1.3);

/** Whether a scene's floor is dark enough that a sprite wants a light rim. */
function darkFloor(scene, defaults) {
  const arena = scene.arena === null ? null : { ...(defaults.arena ?? {}), ...(scene.arena ?? {}) };
  const c = String((arena?.shape ? arena.fill ?? "#8a8c91" : null) ?? scene.bg ?? defaults.bg ?? "#3b3d42");
  const m = /^#([0-9a-f]{6})$/i.exec(c);
  if (!m) return false;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.35;
}

async function still(id, side, rim) {
  const key = `${id}@${side}@${rim ? 1 : 0}`;
  if (stills.has(key)) return;
  const t = await trimmed(id);
  const long = Math.max(t.box.w, t.box.h);
  const k = Math.max(1, Math.ceil(side / long));
  const w = Math.max(1, Math.round((t.box.w * side) / long)), h = Math.max(1, Math.round((t.box.h * side) / long));
  const up = await sharp(t.data, { raw: { width: t.w, height: t.h, channels: 4 } })
    .extract({ left: t.box.x, top: t.box.y, width: t.box.w, height: t.box.h })
    .resize(t.box.w * k, t.box.h * k, { kernel: "nearest" }).png().toBuffer();
  const sized = t.box.w * k === w && t.box.h * k === h ? up
    : await sharp(up).resize(w, h, { kernel: "lanczos3" }).png().toBuffer();
  if (!rim) {
    stills.set(key, { uri: `data:image/png;base64,${sized.toString("base64")}`, w, h, mask: await silhouette(sized) });
    return;
  }
  // The rim: the sprite's shape grown by a few pixels, light and half seen, under it.
  const r = Math.max(2, Math.round(side / 55));
  const { data } = await sharp(sized).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W2 = w + 2 * r, H2 = h + 2 * r;
  const ring = Buffer.alloc(W2 * H2 * 4);
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    let best = 0;
    for (let dy = -r; dy <= r && best < 255; dy++) for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r * r) continue;
      const sx = x - r + dx, sy = y - r + dy;
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
      const al = data[(sy * w + sx) * 4 + 3];
      if (al > best) best = al;
    }
    const o = (y * W2 + x) * 4;
    ring[o] = 236; ring[o + 1] = 240; ring[o + 2] = 248; ring[o + 3] = Math.round(best * 0.55);
  }
  const buf = await sharp(ring, { raw: { width: W2, height: H2, channels: 4 } })
    .composite([{ input: sized, left: r, top: r }]).png().toBuffer();
  stills.set(key, { uri: `data:image/png;base64,${buf.toString("base64")}`, w: W2, h: H2, mask: await silhouette(buf) });
}

/** Where a still is drawn, as points across its box (fractions), 16 by 16. */
async function silhouette(png) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = [];
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    const x = Math.min(info.width - 1, Math.floor(((i + 0.5) / 16) * info.width));
    const y = Math.min(info.height - 1, Math.floor(((j + 0.5) / 16) * info.height));
    if (data[(y * info.width + x) * 4 + 3] > 64) out.push([(i + 0.5) / 16, (j + 0.5) / 16]);
  }
  return out;
}

/** Makes ready every boss and field still a fight's pictures will draw. Call before sceneSvg. */
export async function prepareBosses(fight) {
  const slug = fight.guide?.slug;
  const defaults = fight.defaults ?? {};
  // A cheatsheet's panel belongs to no step: it takes the fight's `*` boss.
  const panels = (fight.cheatsheet?.panels ?? []).map((p) => ({ scene: p.scene, panel: true }));
  for (const item of [...(fight.steps ?? []), ...panels]) {
    const scene = item.scene;
    if (!scene) continue;
    const step = item.panel ? {} : item;
    const rim = darkFloor(scene, defaults);
    for (const b of pts(scene.boss)) {
      const id = bossAt(b, slug, step);
      if (id) await still(id, bossSide((bossPct(b, scene, defaults) / 100) * W), rim);
    }
    for (const s of scene.shapes ?? []) {
      if (s.t !== "art") continue;
      if (!artOf(s.id)) throw new Error(`no picture for "${s.id}" (scripts/guides/field-art.json)`);
      await still(s.id, artSide(s), rim);
    }
  }
}

export function sceneSvg(scene, defaults = {}, at = {}) {
  const frame = scene.frame ?? defaults.frame ?? [4, 3];
  const H = Math.round((W * frame[1]) / frame[0]);
  const X = (p) => (p / 100) * W;
  const Y = (p) => (p / 100) * H;
  const S = (p) => (p / 100) * W; // sizes are in percent of the width
  const out = [];
  const bg = scene.bg ?? defaults.bg ?? "#3b3d42";
  out.push(`<rect width="${W}" height="${H}" fill="${bg}"/>`);

  // The arena: the floor, a soft light in the middle, and a rim.
  const arena = scene.arena === null ? null : { ...(defaults.arena ?? {}), ...(scene.arena ?? {}) };
  if (arena && arena.shape) {
    const fill = arena.fill ?? "#8a8c91";
    const edge = arena.edge ?? "#2b2c30";
    out.push(`<defs><radialGradient id="floor" cx="50%" cy="50%" r="60%">
      <stop offset="0" stop-color="${fill}" stop-opacity="1"/>
      <stop offset="1" stop-color="${fill}" stop-opacity="0.82"/></radialGradient></defs>`);
    const [ax, ay] = arena.at ?? [50, 50];
    if (arena.shape === "circle") {
      out.push(`<circle cx="${X(ax)}" cy="${Y(ay)}" r="${S(arena.r ?? 45)}" fill="url(#floor)" stroke="${edge}" stroke-width="${S(0.8)}"/>`);
    } else {
      const w = S(arena.w ?? 80), h = S(arena.h ?? arena.w ?? 80);
      out.push(`<rect x="${X(ax) - w / 2}" y="${Y(ay) - h / 2}" width="${w}" height="${h}" fill="url(#floor)" stroke="${edge}" stroke-width="${S(0.8)}"/>`);
    }
    // A faint cross through the middle and rings, as a floor would have.
    if (arena.lines !== false) {
      const r = arena.shape === "circle" ? S(arena.r ?? 45) : Math.min(S(arena.w ?? 80), S(arena.h ?? arena.w ?? 80)) / 2;
      out.push(`<g stroke="#ffffff" stroke-opacity="0.10" stroke-width="${S(0.25)}" fill="none">
        <line x1="${X(ax) - r}" y1="${Y(ay)}" x2="${X(ax) + r}" y2="${Y(ay)}"/>
        <line x1="${X(ax)}" y1="${Y(ay) - r}" x2="${X(ax)}" y2="${Y(ay) + r}"/>
        <circle cx="${X(ax)}" cy="${Y(ay)}" r="${r * 0.5}"/></g>`);
    }
  }

  // What is written over the picture: the words, the small dots, and the
  // plate a word sits on (a seat's letter, a tower's number, a name on a white
  // card), a word and its plates making one mark.
  const shapes = scene.shapes ?? [];
  const words = shapes.filter((s) => s.t === "text");
  const sizeOf = (w) => S(w.size ?? 3.2);
  const halfOf = (w) => sizeOf(w) * 0.3 * [...String(w.s)].length;
  const plateOf = (s) => (s.t === "rect" || s.t === "circle" || s.t === "ring") ? words.find((w) =>
    Math.abs(w.at[0] - s.at[0]) < 0.6 && Math.abs(w.at[1] - s.at[1]) < 0.6
    && (s.t === "rect" ? S(s.h) <= sizeOf(w) * 2.2 && S(s.w) <= halfOf(w) * 3.2 + sizeOf(w) * 2 : S(s.r) <= sizeOf(w) * 1.6)) : undefined;
  const marks = words.map((w) => ({ text: w, members: [w] }));
  const markOf = new Map(marks.map((m) => [m.text, m]));
  for (const s of shapes) {
    if (s.t === "text") continue;
    const w = plateOf(s);
    if (w) { markOf.get(w).members.push(s); markOf.set(s, markOf.get(w)); }
    else if ((s.t === "dot" && (s.r ?? 1.6) <= 4.5) || s.t === "art") { const m = { members: [s] }; marks.push(m); markOf.set(s, m); }
  }
  const rimmed = darkFloor(scene, defaults) ? 1 : 0;
  const artAt = (s, sp, [dx, dy] = [0, 0]) => [
    Math.round(Math.min(Math.max(X(s.at[0]) + dx - sp.w / 2, 2), W - sp.w - 2)),
    Math.round(Math.min(Math.max(Y(s.at[1]) + dy - sp.h / 2, 2), H - sp.h - 2)),
  ];
  const artStill = (s) => {
    const sp = stills.get(`${s.id}@${artSide(s)}@${rimmed}`);
    if (!sp) throw new Error(`art ${s.id} not prepared: call prepareBosses(fight) first`);
    return sp;
  };
  // Boxes, in the picture's pixels, a mark's moved by [dx, dy].
  const boxOf = (s, [dx, dy] = [0, 0]) => {
    if (s.t === "text") { const h = halfOf(s), z = sizeOf(s) / 2; return [X(s.at[0]) + dx - h, Y(s.at[1]) + dy - z, X(s.at[0]) + dx + h, Y(s.at[1]) + dy + z]; }
    if (s.t === "rect") {
      const r = (s.rot ?? 0) % 90 ? Math.hypot(S(s.w), S(s.h)) / 2 : null, hw = r ?? S(s.w) / 2, hh = r ?? S(s.h) / 2;
      return [X(s.at[0]) + dx - hw, Y(s.at[1]) + dy - hh, X(s.at[0]) + dx + hw, Y(s.at[1]) + dy + hh];
    }
    if (s.t === "art") { const sp = artStill(s), [x, y] = artAt(s, sp, [dx, dy]); return [x, y, x + sp.w, y + sp.h]; }
    if (s.t === "dot" || s.t === "circle" || s.t === "ring") { const r = S(s.r ?? 1.6); return [X(s.at[0]) + dx - r, Y(s.at[1]) + dy - r, X(s.at[0]) + dx + r, Y(s.at[1]) + dy + r]; }
    if (s.t === "line" || s.t === "arrow") {
      const w = S(s.wd ?? 0.7) * 3;
      return [Math.min(X(s.from[0]), X(s.to[0])) - w, Math.min(Y(s.from[1]), Y(s.to[1])) - w, Math.max(X(s.from[0]), X(s.to[0])) + w, Math.max(Y(s.from[1]), Y(s.to[1])) + w];
    }
    return null;
  };
  const markBox = (m, d) => m.members.map((s) => boxOf(s, d)).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
  const meet = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

  // A word naming a boss on this picture ("Nael", "BJ + CC").
  const names = (label, id) => {
    const parts = id.split("-"), initials = parts.map((p) => p[0]).join("");
    return String(label).toLowerCase().split(/[^a-z]+/).some((t) => t && ((parts.length > 1 && t === initials) || (t.length >= 3 && parts.some((p) => p.startsWith(t)))));
  };
  const ids = pts(scene.boss).map((b) => bossAt(b, at.slug, at.step));
  const naming = (m) => m.text && ids.some((id) => id && names(m.text.s, id));

  // Where each boss stands is settled before anything is drawn.
  //
  // A sprite stands centred on its point, kept inside the picture (a boss on
  // the edge lost its head or its feet). The party's badges and the marks
  // other than its name, drawn over it, may hide most of it where everyone
  // stacks on the boss (a hollow ring hides nothing): then it steps a little
  // aside, to where they hide least, and only if that hides under half as
  // much, being seen weighing twice what the distance and the rims do: where
  // it steps it keeps off the rims of the circles and donuts on the floor,
  // which are what that picture is about.
  const is = S(scene.iconSize ?? defaults.iconSize ?? 6.5);
  const badges = SEATS.flatMap((seat) => pts(scene.roles?.[seat]).map((p) => [X(p[0]) - is / 2, Y(p[1]) - is / 2, X(p[0]) + is / 2, Y(p[1]) + is / 2]));
  // A mark centred on a boss's own point marks where it stands (a tower's
  // number under it): it is drawn over the boss and does not move it.
  const ownMark = (m) => { const [x0, y0, x1, y1] = markBox(m); return pts(scene.boss).some((b) => Math.hypot((x0 + x1) / 2 - X(b[0]), (y0 + y1) / 2 - Y(b[1])) < S(3)); };
  const covers = [...badges, ...marks.filter((m) => !naming(m) && !ownMark(m)).flatMap((m) => m.members.filter((s) => s.t !== "ring").map((s) => boxOf(s)))];
  const share = (x, y, sp, hit) => sp.mask.length ? sp.mask.filter(([fx, fy]) => hit(x + fx * sp.w, y + fy * sp.h)).length / sp.mask.length : 0;
  const hidden = (x, y, sp) => share(x, y, sp, (px, py) => covers.some((c) => px >= c[0] && px <= c[2] && py >= c[1] && py <= c[3]));
  const rims = shapes.flatMap((sh) => sh.t === "circle" || sh.t === "ring" ? [[X(sh.at[0]), Y(sh.at[1]), S(sh.r)]]
    : sh.t === "donut" ? [[X(sh.at[0]), Y(sh.at[1]), S(sh.r)], [X(sh.at[0]), Y(sh.at[1]), S(sh.r2 ?? sh.r / 2)]] : []);
  const onRim = (x, y, sp) => rims.length ? share(x, y, sp, (px, py) => rims.some(([cx, cy, r]) => Math.abs(Math.hypot(px - cx, py - cy) - r) < S(1))) : 0;
  const inside = (x, y, sp) => [
    Math.round(sp.w + 4 > W ? (W - sp.w) / 2 : Math.min(Math.max(x, 2), W - sp.w - 2)),
    Math.round(sp.h + 4 > H ? (H - sp.h) / 2 : Math.min(Math.max(y, 2), H - sp.h - 2)),
  ];
  const bodies = pts(scene.boss).map((b, n) => {
    const bs = S(bossPct(b, scene, defaults));
    const id = ids[n];
    const sp = id ? stills.get(`${id}@${bossSide(bs)}@${darkFloor(scene, defaults) ? 1 : 0}`) : null;
    if (!sp) {
      if (id) throw new Error(`boss ${id} not prepared: call prepareBosses(fight) first`);
      return { b, bs };
    }
    let [x, y] = inside(X(b[0]) - sp.w / 2, Y(b[1]) - sp.h / 2, sp);
    const was = hidden(x, y, sp);
    if (was > BOSS_HIDDEN) {
      const side = Math.max(sp.w, sp.h);
      let best = null;
      for (const m of [0.25, 0.4, 0.55, 0.7]) for (let k = 0; k < 8; k++) {
        const [nx, ny] = inside(x + Math.cos((k * Math.PI) / 4) * m * side, y + Math.sin((k * Math.PI) / 4) * m * side, sp);
        const h = hidden(nx, ny, sp);
        if (h >= was / 2) continue;
        const score = 2 * h + 0.3 * m + onRim(nx, ny, sp);
        if (!best || score < best.score) best = { x: nx, y: ny, score };
      }
      if (best) ({ x, y } = best);
    }
    at.stats?.push({ id, was, now: hidden(x, y, sp), rim: onRim(x, y, sp) });
    return { id, sp, x, y, o: pointOpts(b).o };
  });

  // A name lying on its own boss's body moves, with its plate, just below
  // its feet, or above it, or beside it, or by a corner: the first of those
  // that is in the picture and clear of the party, of the other marks and of
  // every boss.
  // Where none is, it stays, drawn over the boss (below), still read.
  const shift = new Map(); // shape -> [dx, dy] in pixels
  const onBody = (box, b) => share(b.x, b.y, b.sp, (px, py) => px >= box[0] && px <= box[2] && py >= box[1] && py <= box[3]) > 0;
  for (const m of marks) {
    if (!naming(m)) continue;
    const others = marks.filter((o) => o !== m).map((o) => markBox(o, shift.get(o.members[0])));
    const clear = (d) => {
      const bx = markBox(m, d);
      return bx[0] >= 0 && bx[2] <= W && bx[1] >= 0 && bx[3] <= H && !badges.some((c) => meet(c, bx))
        && !others.some((c) => meet(c, bx)) && !bodies.some((b) => b.sp && onBody(bx, b));
    };
    let d = [0, 0];
    for (const b of bodies) {
      if (!b.sp || !names(m.text.s, b.id) || !onBody(markBox(m, d), b)) continue;
      const bx = markBox(m, d), hw = (bx[2] - bx[0]) / 2, hh = (bx[3] - bx[1]) / 2, cx = (bx[0] + bx[2]) / 2, cy = (bx[1] + bx[3]) / 2;
      const gap = sizeOf(m.text) * 0.25, to = ([nx, ny]) => [d[0] + nx - cx, d[1] + ny - cy];
      const below = to([cx, b.y + b.sp.h + hh + gap]), above = to([cx, b.y - hh - gap]);
      const right = to([b.x + b.sp.w + hw + gap, b.y + b.sp.h / 2]), left = to([b.x - hw - gap, b.y + b.sp.h / 2]);
      const corners = [[b.x + b.sp.w + hw, b.y - hh], [b.x - hw, b.y - hh], [b.x + b.sp.w + hw, b.y + b.sp.h + hh], [b.x - hw, b.y + b.sp.h + hh]].map(to);
      const pick = [...(cy >= b.y + b.sp.h / 2 ? [below, above] : [above, below]), right, left, ...corners].find(clear);
      at.labels?.push({ s: m.text.s, from: [cx, cy], to: pick ? [cx + pick[0] - d[0], cy + pick[1] - d[1]] : null });
      if (pick) d = pick;
    }
    if (d[0] || d[1]) for (const s of m.members) shift.set(s, d);
  }

  // A mark a sprite touches is drawn over the bosses; so is a thin line or
  // mark after it that crosses it, which was drawn over it before. Everything
  // else keeps its place under the bosses, so a picture without a sprite is
  // drawn as it always was.
  const boxes = bodies.filter((b) => b.sp).map((b) => [b.x, b.y, b.x + b.sp.w, b.y + b.sp.h]);
  const lifted = new Set();
  for (const m of marks) if (boxes.some((bb) => meet(bb, markBox(m, shift.get(m.members[0]))))) m.members.forEach((s) => lifted.add(s));
  if (lifted.size) shapes.forEach((s, i) => {
    if (lifted.has(s) || !(markOf.has(s) || s.t === "line" || s.t === "arrow")) return;
    const bx = boxOf(s, shift.get(s));
    if (shapes.slice(0, i).some((p) => lifted.has(p) && meet(boxOf(p, shift.get(p)), bx))) (markOf.get(s)?.members ?? [s]).forEach((q) => lifted.add(q));
  });
  const under = shapes.filter((s) => !lifted.has(s));
  const over = shapes.filter((s) => lifted.has(s));

  const draw = (s0) => {
    const d = shift.get(s0);
    const s = d ? { ...s0, at: [s0.at[0] + (d[0] * 100) / W, s0.at[1] + (d[1] * 100) / H] } : s0;
    const c = col(s.c);
    const o = s.o ?? 0.45;
    const stroke = `stroke="${c}" stroke-opacity="${Math.min(1, o + 0.4)}" stroke-width="${S(s.wd ?? 0.35)}"`;
    if (s.t === "circle") {
      out.push(`<circle cx="${X(s.at[0])}" cy="${Y(s.at[1])}" r="${S(s.r)}" fill="${c}" fill-opacity="${o}" ${stroke}/>`);
    } else if (s.t === "ring") {
      out.push(`<circle cx="${X(s.at[0])}" cy="${Y(s.at[1])}" r="${S(s.r)}" fill="none" stroke="${c}" stroke-width="${S(s.wd ?? 0.6)}" stroke-opacity="${s.o ?? 0.95}"/>`);
    } else if (s.t === "donut") {
      const cx = X(s.at[0]), cy = Y(s.at[1]), R = S(s.r), r = S(s.r2 ?? s.r / 2);
      out.push(`<path fill-rule="evenodd" d="M ${cx - R} ${cy} a ${R} ${R} 0 1 0 ${2 * R} 0 a ${R} ${R} 0 1 0 ${-2 * R} 0 Z M ${cx - r} ${cy} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0 Z" fill="${c}" fill-opacity="${o}" ${stroke}/>`);
    } else if (s.t === "cone") {
      const cx = X(s.at[0]), cy = Y(s.at[1]), L = S(s.len ?? 60);
      const a0 = ((s.dir ?? 0) - (s.spread ?? 90) / 2 - 90) * (Math.PI / 180);
      const a1 = ((s.dir ?? 0) + (s.spread ?? 90) / 2 - 90) * (Math.PI / 180);
      const large = (s.spread ?? 90) > 180 ? 1 : 0;
      out.push(`<path d="M ${cx} ${cy} L ${cx + L * Math.cos(a0)} ${cy + L * Math.sin(a0)} A ${L} ${L} 0 ${large} 1 ${cx + L * Math.cos(a1)} ${cy + L * Math.sin(a1)} Z" fill="${c}" fill-opacity="${o}" ${stroke}/>`);
    } else if (s.t === "rect") {
      const cx = X(s.at[0]), cy = Y(s.at[1]), w = S(s.w), h = S(s.h);
      out.push(`<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" transform="rotate(${s.rot ?? 0} ${cx} ${cy})" fill="${c}" fill-opacity="${o}" ${stroke}/>`);
    } else if (s.t === "line" || s.t === "arrow") {
      const x1 = X(s.from[0]), y1 = Y(s.from[1]), x2 = X(s.to[0]), y2 = Y(s.to[1]);
      const wd = S(s.wd ?? 0.7);
      out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${wd}" stroke-linecap="round" ${s.dash ? `stroke-dasharray="${wd * 2.5} ${wd * 2}"` : ""} stroke-opacity="${s.o ?? 0.95}"/>`);
      if (s.t === "arrow") {
        const a = Math.atan2(y2 - y1, x2 - x1), hl = wd * 4.2;
        const p1 = [x2 - hl * Math.cos(a - 0.45), y2 - hl * Math.sin(a - 0.45)];
        const p2 = [x2 - hl * Math.cos(a + 0.45), y2 - hl * Math.sin(a + 0.45)];
        out.push(`<path d="M ${x2} ${y2} L ${p1[0]} ${p1[1]} L ${p2[0]} ${p2[1]} Z" fill="${c}" fill-opacity="${s.o ?? 0.95}"/>`);
      }
    } else if (s.t === "text") {
      const size = S(s.size ?? 3.2);
      const tx = X(s.at[0]), ty = Y(s.at[1]);
      out.push(`<text x="${tx}" y="${ty}" font-family="Arial, Leelawadee UI, sans-serif" font-weight="700" font-size="${size}" fill="${c === COLOR.orange ? "#fff" : c}" text-anchor="middle" dominant-baseline="middle" stroke="#000" stroke-opacity="0.6" stroke-width="${size * 0.12}" paint-order="stroke">${esc(s.s)}</text>`);
    } else if (s.t === "art") {
      const sp = artStill(s);
      const [x, y] = artAt(s, sp);
      const fade = s.o == null ? "" : ` opacity="${s.o}"`;
      if (s.shadow !== 0) out.push(`<ellipse cx="${x + sp.w / 2}" cy="${y + sp.h - sp.h * 0.04}" rx="${sp.w * 0.4}" ry="${Math.max(3, sp.h * 0.06)}" fill="#000" fill-opacity="${+(0.32 * (s.o ?? 1)).toFixed(3)}"/>`);
      const turn = s.flip ? ` transform="matrix(-1 0 0 1 ${2 * x + sp.w} 0)"` : "";
      out.push(`<image href="${sp.uri}" x="${x}" y="${y}" width="${sp.w}" height="${sp.h}"${fade}${turn} style="image-rendering:pixelated" image-rendering="pixelated"/>`);
    } else if (s.t === "dot") {
      out.push(`<circle cx="${X(s.at[0])}" cy="${Y(s.at[1])}" r="${S(s.r ?? 1.6)}" fill="${c}" fill-opacity="${s.o ?? 1}" stroke="#000" stroke-opacity="0.5" stroke-width="${S(0.25)}"/>`);
    } else {
      throw new Error(`unknown shape ${s.t}`);
    }
  };
  under.forEach(draw);

  // The waymarks, the game's own.
  const ways = scene.waymarks === null ? {} : { ...(defaults.waymarks ?? {}), ...(scene.waymarks ?? {}) };
  const ms = S(scene.markSize ?? defaults.markSize ?? 5.5);
  for (const k of WAYMARKS) {
    if (!ways[k]) continue;
    out.push(`<image href="${icon(k)}" x="${X(ways[k][0]) - ms / 2}" y="${Y(ways[k][1]) - ms / 2}" width="${ms}" height="${ms}" opacity="0.9"/>`);
  }

  // The boss, and anything else that is a body rather than a shape: a soft
  // shadow under its feet so it reads as standing on the floor; its box is
  // at whole pixels, so the still lands on the picture's own pixels without
  // being drawn again.
  for (const { b, bs, sp: s, x, y, o } of bodies) {
    if (!s) {
      out.push(`<image href="${icon("boss")}" x="${X(b[0]) - bs / 2}" y="${Y(b[1]) - bs / 2}" width="${bs}" height="${bs}"/>`);
      continue;
    }
    out.push(`<ellipse cx="${x + s.w / 2}" cy="${y + s.h - s.h * 0.04}" rx="${s.w * 0.42}" ry="${Math.max(4, s.h * 0.07)}" fill="#000" fill-opacity="${o == null ? 0.38 : +(0.38 * o).toFixed(3)}"/>`);
    out.push(`<image href="${s.uri}" x="${x}" y="${y}" width="${s.w}" height="${s.h}"${o == null ? "" : ` opacity="${o}"`} style="image-rendering:pixelated" image-rendering="pixelated"/>`);
  }
  over.forEach(draw);

  // The party: the game's role badge, with the seat written on it, because
  // MT and ST wear the same badge in the game.
  for (const seat of SEATS) {
    for (const p of pts(scene.roles?.[seat])) {
      const x = X(p[0]), y = Y(p[1]);
      out.push(`<image href="${icon(seat)}" x="${x - is / 2}" y="${y - is / 2}" width="${is}" height="${is}"/>`);
      const tw = is * 0.62, th = is * 0.36;
      out.push(`<rect x="${x + is * 0.12}" y="${y + is * 0.22}" width="${tw}" height="${th}" rx="${th * 0.3}" fill="${SEAT_BADGE[seat]}" stroke="#fff" stroke-width="${S(0.15)}"/>`);
      out.push(`<text x="${x + is * 0.12 + tw / 2}" y="${y + is * 0.22 + th / 2}" font-family="Arial, sans-serif" font-weight="700" font-size="${th * 0.78}" fill="#fff" text-anchor="middle" dominant-baseline="central">${seat}</text>`);
    }
  }

  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${out.join("")}</svg>`, w: W, h: H };
}

/**
 * Where each seat stands in a scene, as the page's spots: percent of the picture.
 *
 * `strict` says which seats get a ring (the owner, 2026-11-25: "วงตำแหน่ง
 * เฉพาะส่วนที่ strict position จริงๆ"): true or left out, every seat in the
 * picture; false, none — everybody together, a shape being shown, a rough
 * place; a list, only those seats. A seat without a ring keeps its line.
 */
export function sceneSpots(scene, says = {}, strict = true, saysEn = {}) {
  const spots = {};
  const ringed = (seat) => strict === true || strict == null || (Array.isArray(strict) && strict.includes(seat));
  for (const seat of SEATS) {
    const at = ringed(seat)
      ? pts(scene.roles?.[seat]).slice(0, 4).map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10])
      : [];
    const say = says[seat]?.trim();
    const sayEn = saysEn?.[seat]?.trim();
    if (at.length || say || sayEn) {
      spots[seat] = { ...(at.length ? { at } : {}), ...(say ? { say } : {}), ...(sayEn ? { say_en: sayEn } : {}) };
    }
  }
  return spots;
}

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith("--"));
  if (!file) { console.error("usage: render.mjs <fight.json> [--only n] [--out dir]"); process.exit(1); }
  const only = args.includes("--only") ? Number(args[args.indexOf("--only") + 1]) : null;
  const fight = JSON.parse(readFileSync(file, "utf8"));
  const out = args.includes("--out") ? args[args.indexOf("--out") + 1] : join(dirname(file), fight.guide.slug);
  mkdirSync(out, { recursive: true });
  const defaults = fight.defaults ?? {};
  await prepareBosses(fight);
  let n = 0;
  for (const [i, step] of fight.steps.entries()) {
    if (only != null && i !== only) continue;
    if (!step.scene) continue;
    const { svg } = sceneSvg(step.scene, defaults, { slug: fight.guide?.slug, step });
    const name = `${String(i).padStart(2, "0")}.webp`;
    await sharp(Buffer.from(svg)).webp({ quality: 90, smartSubsample: true }).toFile(join(out, name));
    n++;
  }
  console.log(`${n} pictures → ${out}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
