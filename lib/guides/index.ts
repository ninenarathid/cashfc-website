import { CRITERION_DUNGEONS } from "@/lib/duties";
import { SUPABASE_URL } from "@/lib/supabase/config";
import tells from "./tells.json";
import extremeTells from "./extremeTells.json";
import raidTells from "./raidTells.json";

export const guideClips = { ...tells, ...extremeTells, ...raidTells };

/**
 * A guide, read by your own spot (v344).
 *
 * The owner's word, 2026-11-25: not the guide planned before — a fight written
 * as coordinates, with timings, variants and a quiz — but wtfdig's: pick your
 * role, and every step of the fight is one picture with everything dimmed
 * except where you stand, and a line saying what it is. One picture serves all
 * eight seats; what a seat adds is a point or two on it and a sentence.
 *
 * Admins make them in the page itself, so all of this lives in the database
 * and the page reads it from there.
 */

/** The eight seats, as the strategies name them. */
export const SEATS = ["MT", "ST", "H1", "H2", "D1", "D2", "D3", "D4"] as const;
export type Seat = (typeof SEATS)[number];

export const isSeat = (s: unknown): s is Seat =>
  typeof s === "string" && (SEATS as readonly string[]).includes(s);

/** Format only complete lists of assignments. Preserve the author's order and
 * leave prose, priorities, alternatives and incomplete groups untouched. */
export function seatAssignments(line: string) {
  if (!line.includes(" / ")) return null;
  const start = line.search(/\b(?:MT|ST|H[12]|D[1-4])\b/);
  if (start < 0) return null;
  const items = line.slice(start).split(" / ");
  const pairs = items.length === 4;
  if (!pairs && items.length !== 8) return null;
  const seats = new Set<string>();
  for (const item of items) {
    const group = pairs ? item.split("·") : [item.slice(0, 2)];
    if (pairs ? group.length !== 2 : !/^.. [\p{L}\p{M}-]{1,28}$/u.test(item)) return null;
    for (const seat of group) {
      if (!isSeat(seat) || seats.has(seat)) return null;
      seats.add(seat);
    }
  }
  return { label: line.slice(0, start), items, pairs };
}

/** A party of four, as the criterion dungeons are played: one tank, one healer, two DPS. */
export const LIGHT_PARTY: readonly Seat[] = ["MT", "H1", "D1", "D2"];

/** The seat in a party of four that a full party's seat plays. */
const LIGHT_OF: Record<Seat, Seat> = {
  MT: "MT", ST: "MT", H1: "H1", H2: "H1", D1: "D1", D2: "D2", D3: "D1", D4: "D2",
};

/** The seats a guide is read by: four for a criterion dungeon, eight for everything else. */
export const seatsFor = (contentKey: string | null | undefined): readonly Seat[] =>
  contentKey?.startsWith("cri:") ? LIGHT_PARTY : SEATS;

/**
 * A reader's seat in a guide with fewer of them: an ST reads a party of four
 * as its tank, an H2 as its healer, a D3 as D1 and a D4 as D2. What they
 * picked is still what every eight-seat guide opens with.
 */
export const seatAmong = (seat: Seat, seats: readonly Seat[]): Seat =>
  seats.includes(seat) ? seat : LIGHT_OF[seat];

/** The three parties of an alliance raid, as its guides name them. */
export const PARTIES = ["A", "B", "C"] as const;
export type Party = (typeof PARTIES)[number];

export const isParty = (p: unknown): p is Party =>
  typeof p === "string" && (PARTIES as readonly string[]).includes(p);

/**
 * The parties a guide is read by: a chaotic alliance raid is twenty-four, so
 * its reader picks a party as well as a seat (the owner, 2026-12-15: "ช่วยทำ
 * ให้เลือกดูได้ด้วยว่า เล่นตำแหน่งไหนใน party ไหน"). None for everything else.
 */
export const partiesFor = (contentKey: string | null | undefined): readonly Party[] | null =>
  contentKey?.startsWith("cha:") ? PARTIES : null;

/** Which role a seat is, for its colour. D3 the physical ranged, D4 the caster. */
export const SEAT_ROLE: Record<Seat, "tank" | "healer" | "dps"> = {
  MT: "tank", ST: "tank", H1: "healer", H2: "healer",
  D1: "dps", D2: "dps", D3: "dps", D4: "dps",
};

/**
 * The game's role colours: the blue, green and red every party list wears,
 * deep enough that white text on them passes AA (5.7, 5.1 and 5.0 to 1).
 */
export const ROLE_COLOR = { tank: "#3a62c2", healer: "#2f7d3b", dps: "#c2453c" } as const;

export const seatColor = (s: Seat) => ROLE_COLOR[SEAT_ROLE[s]];

/** The game's role badge for a seat (public/guides/icons, from RaidPlan). */
export const seatIcon = (s: Seat) => `/guides/icons/${s}.png`;

export const CATEGORIES = ["savage", "extreme", "ultimate", "chaotic", "other"] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABEL: Record<Category, string> = {
  savage: "Savage", extreme: "Extreme", ultimate: "Ultimate", chaotic: "Chaotic", other: "Other",
};

export const isCategory = (s: unknown): s is Category =>
  typeof s === "string" && (CATEGORIES as readonly string[]).includes(s);

/**
 * The shelf's headings: the guide types, with the criterion and variant
 * dungeons under one of their own (the owner, 2026-11-26: "แยกหัวข้อเป็น
 * Criterion / Variant ให้ด้วย"). Told apart by the duty a guide is tied to,
 * so a criterion guide keeps its category and the database needs no new one.
 */
export type ShelfKind = Category | "criterion";

export const isCriterionKey = (contentKey: string | null | undefined): boolean =>
  !!contentKey?.startsWith("cri:");

export const shelfKindOf = (g: { category: Category; content_key: string | null }): ShelfKind =>
  isCriterionKey(g.content_key) ? "criterion" : g.category;

export const SHELF_LABEL: Record<ShelfKind, string> = { ...CATEGORY_LABEL, criterion: "Criterion / Variant" };

/**
 * What a guide is, in a word or two: its category, or for a criterion or
 * variant dungeon the game's own kind ("Criterion (Savage)", "Variant").
 */
export function kindLabel(g: { category: string; content_key: string | null }): string {
  if (isCriterionKey(g.content_key)) {
    const duty = g.content_key!.slice("cri:".length);
    return CRITERION_DUNGEONS.find((c) => c.duty === duty)?.kind ?? "Criterion";
  }
  return CATEGORY_LABEL[isCategory(g.category) ? g.category : "other"];
}

/** Where a new guide's plan comes from unless it says otherwise: "Strategy from game8". */
export const DEFAULT_SOURCE = "game8";

/** Newest first: the tier people are on is the one they are reading about. */
export const EXPANSIONS = ["Dawntrail", "Endwalker", "Shadowbringers", "Stormblood", "Heavensward", "A Realm Reborn"];

/** A point on a picture, in percent of its width and height. */
export type Point = [number, number];

/** What one seat does in one step. */
export interface SeatSpot {
  at?: Point[];
  say?: string;
  /** The same line in English (v346). */
  say_en?: string;
}

export type Spots = Partial<Record<Seat, SeatSpot>>;

/** One panel of a cheatsheet: a heading, a picture, where each seat stands on it. */
export interface CheatPanel {
  title: string;
  title_en?: string;
  path?: string;
  w?: number;
  h?: number;
  ring?: number;
  spots?: Spots;
  lines?: string[];
  lines_en?: string[];
}

/** A small picture of what to watch for: the boss's pose, an object at the edge. */
export interface Ref {
  path: string;
  w: number;
  h: number;
  say?: string;
  say_en?: string;
  /**
   * Whose picture it is and the way back to it (v350): a frame from a
   * creator's video carries their name and a link to the video at that
   * moment (the owner, 2026-11-25: "เขียน credit แนบลิงค์ให้ด้วย").
   */
  by?: string;
  url?: string;
}

export interface GuideRow {
  id: number;
  slug: string;
  name: string;
  short: string | null;
  expansion: string;
  category: Category;
  patch: string | null;
  source_name: string | null;
  source_url: string | null;
  note: string | null;
  note_en: string | null;
  /** What the fight asks before you go in (v347). */
  req_level: number | null;
  req_ilvl: number | null;
  req_party: number | null;
  req_minutes: number | null;
  unlock: string | null;
  unlock_en: string | null;
  /** Maps of where to go to unlock it (v348). */
  unlock_pics: Ref[];
  /** The strat's macro to paste into the game, and its cheatsheet (v349). */
  macro_en: string | null;
  macro_ja: string | null;
  /** The cheatsheet as panels, lit for the reader's seat where fixed (v349). */
  cheat_panels: CheatPanel[];
  cheat_pics: Ref[];
  cheat_pics_en: Ref[];
  /** Where the macro and the cheatsheet come from, when not the plan's source. */
  xref_name: string | null;
  xref_url: string | null;
  /** The party finder's key for the duty: `ex:Enuo`, `sav:M9S`. */
  content_key: string | null;
  published: boolean;
  sort: number;
}

/** A duty a guide can be for, as the party finder names it. */
export interface DutyOption {
  key: string;
  label: string;
  /** The duty's banner, the one the party finder wears (public/duty/…). */
  art?: string;
  /** Where in it the subject is, for a crop. */
  focus?: string;
}

/** The party finder, opened on its form with this duty already chosen. */
export const partyFor = (contentKey: string) =>
  `/party?new=1&duty=${encodeURIComponent(contentKey)}`;

export interface StepRow {
  id: number;
  guide_id: number;
  sort: number;
  phase: string | null;
  /** The big mechanic this step is one part of; consecutive ones share a box. */
  mech: string | null;
  name: string;
  note: string | null;
  /** The English beside the Thai (v346); empty falls back to the Thai. */
  phase_en: string | null;
  mech_en: string | null;
  name_en: string | null;
  note_en: string | null;
  /**
   * Which way of playing the mechanic this step belongs to (v350), as the
   * tab's name; null belongs to every way. See plansOf.
   */
  plan: string | null;
  plan_en: string | null;
  picture: string | null;
  pic_w: number | null;
  pic_h: number | null;
  ring: number;
  spots: Spots;
  refs: Ref[];
}

export const GUIDE_COLUMNS =
  "id, slug, name, short, expansion, category, patch, source_name, source_url, note, note_en, content_key, published, sort, req_level, req_ilvl, req_party, req_minutes, unlock, unlock_en, unlock_pics, macro_en, macro_ja, cheat_panels, cheat_pics, cheat_pics_en, xref_name, xref_url";
export const STEP_COLUMNS =
  "id, guide_id, sort, phase, mech, name, note, phase_en, mech_en, name_en, note_en, plan, plan_en, picture, pic_w, pic_h, ring, spots, refs";

/** The same limits v344 holds the database to. */
export const LIMITS = {
  name: 80, short: 20, phase: 60, mech: 80, plan: 40, refBy: 60, refUrl: 300, refs: 4, refSay: 160, stepNote: 1000, guideNote: 1000, say: 200,
  points: 4, ringMin: 3, ringMax: 30, sourceName: 80, sourceUrl: 300, slug: 40,
} as const;

export const RING_DEFAULT = 9;

/* ── what a fight gives (v347) ───────────────────────────────────────────── */

export const REWARD_KINDS = ["token", "weapon", "mount", "minion", "orchestrion", "accessory", "other"] as const;
export type RewardKind = (typeof REWARD_KINDS)[number];

/** One piece of a set: one weapon of a job. */
export interface Piece {
  name: string;
  job?: string;
  icon?: string;
}

export interface RewardRow {
  id: number;
  guide_id: number;
  sort: number;
  kind: RewardKind;
  /** As the English client names it. */
  name: string;
  ilvl: number | null;
  say: string | null;
  say_en: string | null;
  icon: string | null;
  pics: Ref[];
  pieces: Piece[];
}

export const REWARD_COLUMNS = "id, guide_id, sort, kind, name, ilvl, say, say_en, icon, pics, pieces";

/** A reward from the database, made safe to draw: our own pictures only. */
export function cleanReward(row: RewardRow): RewardRow {
  const kind = (REWARD_KINDS as readonly string[]).includes(row.kind) ? row.kind : "other";
  const pieces = Array.isArray(row.pieces)
    ? row.pieces.slice(0, 40).flatMap((p): Piece[] => {
      if (!p || typeof p !== "object" || typeof p.name !== "string" || !p.name.trim()) return [];
      return [{
        name: p.name.slice(0, 80),
        ...(typeof p.job === "string" && p.job.trim() ? { job: p.job.slice(0, 20) } : {}),
        ...(isPicturePath(p.icon) ? { icon: p.icon } : {}),
      }];
    })
    : [];
  return { ...row, kind, icon: isPicturePath(row.icon) ? row.icon : null, pics: cleanRefs(row.pics), pieces };
}

/* ── pictures ────────────────────────────────────────────────────────────── */

/** The only shape v344 lets into `picture`: `<uploader>/g-<time>-<random>.<ext>`. */
const PICTURE_PATH =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/g-[0-9]{10,16}-[a-z0-9]{4,12}\.(webp|jpg|png)$/;

export const isPicturePath = (s: unknown): s is string =>
  typeof s === "string" && s.length <= 120 && PICTURE_PATH.test(s);

export const newPicturePath = (userId: string, ext: "webp" | "jpg" | "png"): string =>
  `${userId}/g-${Date.now()}-${Math.random().toString(36).slice(2, 8).padEnd(4, "0")}.${ext}`;

export function pictureUrl(path: string | null | undefined): string | null {
  if (!isPicturePath(path) || !SUPABASE_URL) return null;
  return `${SUPABASE_URL}/storage/v1/object/public/guides/${path}`;
}

/** How wide a picture is kept: sharp on a phone's dense screen, small on the wire. */
export const PICTURE_MAX = 1400;

/** The size to draw a picture down to, keeping its shape. */
export function fitPicture(w: number, h: number, max = PICTURE_MAX): { w: number; h: number } {
  if (w <= 0 || h <= 0) return { w: 0, h: 0 };
  const k = Math.min(1, max / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

/* ── reading what the database hands back ───────────────────────────────── */

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** A coordinate as it is stored: a number from 0 to 100, to one decimal. */
export const roundPct = (n: number) => Math.round(clamp(n, 0, 100) * 10) / 10;

/**
 * Spots as the page may draw them.
 *
 * The database already refuses anything else (guide_spots_ok), so this only
 * matters for a row written by hand with the service key; but the points go
 * into an SVG, and the page draws nothing it did not expect.
 */
export function cleanSpots(raw: unknown): Spots {
  const out: Spots = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!isSeat(k) || !v || typeof v !== "object" || Array.isArray(v)) continue;
    const src = v as { at?: unknown; say?: unknown };
    const spot: SeatSpot = {};
    if (Array.isArray(src.at)) {
      const pts: Point[] = [];
      for (const p of src.at.slice(0, LIMITS.points)) {
        if (Array.isArray(p) && p.length === 2
          && typeof p[0] === "number" && typeof p[1] === "number"
          && Number.isFinite(p[0]) && Number.isFinite(p[1])) {
          pts.push([roundPct(p[0]), roundPct(p[1])]);
        }
      }
      if (pts.length) spot.at = pts;
    }
    if (typeof src.say === "string" && src.say.trim()) spot.say = src.say.trim().slice(0, LIMITS.say);
    const en = (src as { say_en?: unknown }).say_en;
    if (typeof en === "string" && en.trim()) spot.say_en = en.trim().slice(0, LIMITS.say);
    if (spot.at || spot.say || spot.say_en) out[k] = spot;
  }
  return out;
}

export const cleanRing = (n: unknown) =>
  typeof n === "number" && Number.isFinite(n)
    ? Math.round(clamp(n, LIMITS.ringMin, LIMITS.ringMax)) : RING_DEFAULT;

/**
 * A link the page may put on a picture: https, a host, nothing that could
 * close an attribute or start a tag. The same pattern v350 holds the database
 * to; checked again here because the page draws it as an <a href>.
 */
export const isCreditUrl = (s: unknown): s is string =>
  typeof s === "string" && s.length <= LIMITS.refUrl && /^https:\/\/[A-Za-z0-9.-]+(\/[^\s"'<>]*)?$/.test(s);

/** Reference pictures as the page may draw them: only our own paths, sized. */
export function cleanRefs(raw: unknown): Ref[] {
  if (!Array.isArray(raw)) return [];
  const out: Ref[] = [];
  for (const r of raw.slice(0, LIMITS.refs)) {
    if (!r || typeof r !== "object") continue;
    const v = r as { path?: unknown; w?: unknown; h?: unknown; say?: unknown; say_en?: unknown; by?: unknown; url?: unknown };
    if (!isPicturePath(v.path) || typeof v.w !== "number" || typeof v.h !== "number"
      || !(v.w > 0) || !(v.h > 0)) continue;
    const say = typeof v.say === "string" && v.say.trim() ? v.say.trim().slice(0, LIMITS.refSay) : undefined;
    const sayEn = typeof v.say_en === "string" && v.say_en.trim() ? v.say_en.trim().slice(0, LIMITS.refSay) : undefined;
    const by = typeof v.by === "string" && v.by.trim() ? v.by.trim().slice(0, LIMITS.refBy) : undefined;
    const url = isCreditUrl(v.url) ? v.url : undefined;
    out.push({
      path: v.path, w: Math.round(v.w), h: Math.round(v.h),
      ...(say ? { say } : {}), ...(sayEn ? { say_en: sayEn } : {}), ...(by ? { by } : {}), ...(url ? { url } : {}),
    });
  }
  return out;
}

/**
 * The videos a guide's pictures were taken from, once each, for the credit
 * at the foot of the page: a creator and the video's own address, the moment
 * (?t=, &t=) left off.
 */
export function videosOf(steps: StepRow[]): { by: string; url: string }[] {
  const seen = new Map<string, { by: string; url: string }>();
  const clips = Object.values(guideClips);
  for (const s of steps) {
    for (const r of s.refs) {
      if (!r.by || !r.url) continue;
      const url = r.url.replace(/[?&]t=[^&]*$/, "").replace(/([?&])t=[^&]*&/, "$1");
      if (!seen.has(url)) seen.set(url, { by: r.by, url });
      // Keep the original reference and also credit any additional POV.
      for (const clip of clips) {
        if (clip.ref !== r.url) continue;
        const source = clip.url.split("?")[0];
        if (!seen.has(source)) seen.set(source, { by: clip.by, url: source });
      }
    }
  }
  return [...seen.values()];
}

/** Cheatsheet panels as the page may draw them. */
export function cleanPanels(raw: unknown): CheatPanel[] {
  if (!Array.isArray(raw)) return [];
  const words = (x: unknown) => (Array.isArray(x)
    ? x.filter((l): l is string => typeof l === "string").slice(0, 6).map((l) => l.slice(0, 40)) : undefined);
  return raw.slice(0, 16).flatMap((r): CheatPanel[] => {
    if (!r || typeof r !== "object") return [];
    const v = r as Record<string, unknown>;
    if (typeof v.title !== "string" || !v.title.trim()) return [];
    const pic = isPicturePath(v.path) && typeof v.w === "number" && typeof v.h === "number" && v.w > 0 && v.h > 0;
    return [{
      title: v.title.slice(0, 60),
      ...(typeof v.title_en === "string" && v.title_en.trim() ? { title_en: v.title_en.slice(0, 60) } : {}),
      ...(pic ? { path: v.path as string, w: v.w as number, h: v.h as number } : {}),
      ring: cleanRing(v.ring),
      spots: cleanSpots(v.spots),
      ...(words(v.lines)?.length ? { lines: words(v.lines) } : {}),
      ...(words(v.lines_en)?.length ? { lines_en: words(v.lines_en) } : {}),
    }];
  });
}

/** A step from the database, made safe to draw. */
export function cleanStep(row: StepRow): StepRow {
  return {
    ...row, mech: row.mech?.trim() || null,
    plan: row.plan?.trim() || null, plan_en: row.plan_en?.trim() || null,
    spots: cleanSpots(row.spots), ring: cleanRing(row.ring), refs: cleanRefs(row.refs),
  };
}

/* ── editing ─────────────────────────────────────────────────────────────── */

/** Puts a point down, or takes away the one under the tap. */
export function togglePoint(points: Point[], at: Point, near: number): Point[] {
  const hit = points.findIndex(([x, y]) => Math.hypot(x - at[0], y - at[1]) <= near);
  if (hit >= 0) return points.filter((_, i) => i !== hit);
  if (points.length >= LIMITS.points) return [...points.slice(1), [roundPct(at[0]), roundPct(at[1])]];
  return [...points, [roundPct(at[0]), roundPct(at[1])]];
}

/** Spots with one seat changed; a seat left with nothing is taken out. */
export function withSeat(spots: Spots, seat: Seat, next: SeatSpot): Spots {
  const out: Spots = { ...spots };
  const at = next.at?.length ? next.at : undefined;
  const say = next.say?.trim() ? next.say : undefined;
  const sayEn = next.say_en?.trim() ? next.say_en : undefined;
  if (!at && !say && !sayEn) delete out[seat];
  else out[seat] = { ...(at ? { at } : {}), ...(say ? { say } : {}), ...(sayEn ? { say_en: sayEn } : {}) };
  return out;
}

/**
 * One seat's spot as one party reads it. A twenty-four's guide gives a seat
 * its parties' points in order, A then B then C, so a seat with three points
 * stands at its own party's, and one point is everybody's. A line written
 * "B: …" belongs to party B alone and is shown without its letter; a line
 * with no letter is everybody's.
 */
export function spotForParty(spot: SeatSpot, party: Party): SeatSpot {
  const k = PARTIES.indexOf(party);
  const at = spot.at?.length === PARTIES.length ? [spot.at[k]] : spot.at;
  const own = (s: string | undefined) => {
    if (!s) return undefined;
    const kept = s.split("\n").flatMap((line) => {
      const m = /^\s*([ABC])\s*[:：]\s*/.exec(line);
      if (!m) return [line];
      return m[1] === party ? [line.slice(m[0].length)] : [];
    }).join("\n").trim();
    return kept || undefined;
  };
  const say = own(spot.say), sayEn = own(spot.say_en);
  return { ...(at?.length ? { at } : {}), ...(say ? { say } : {}), ...(sayEn ? { say_en: sayEn } : {}) };
}

/** Every seat's spot as one party reads it (see spotForParty). */
export function spotsForParty(spots: Spots, party: Party): Spots {
  const out: Spots = {};
  for (const [seat, spot] of Object.entries(spots) as [Seat, SeatSpot][]) {
    const mine = spotForParty(spot, party);
    if (mine.at || mine.say || mine.say_en) out[seat] = mine;
  }
  return out;
}

/**
 * A guide's words in the reader's language: the English where somebody has
 * written it, the Thai otherwise (v346). A guide half translated still reads
 * whole, and an English reader seeing one Thai line knows what is missing.
 */
export function inLang(lang: string, th: string | null | undefined, en: string | null | undefined): string {
  if (lang === "en" && en?.trim()) return en;
  return th ?? en ?? "";
}

/** An address for a fight from its short name: "M9S" → "m9s". */
export function slugify(s: string): string {
  return s.toLowerCase().normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, LIMITS.slug)
    .replace(/-+$/g, "");
}

export const isSlug = (s: string) => /^[a-z0-9][a-z0-9-]{0,39}$/.test(s);

/** Steps that belong together on the page: one big mechanic, or one step on its own. */
export interface Block {
  mech: string | null;
  steps: StepRow[];
}

/**
 * Steps in reading order, cut into their phases, and inside a phase into
 * blocks.
 *
 * A phase is only a heading: the steps under one are the ones that follow it
 * until the next phase name. A step with no phase stays under the one before.
 * A block is a run of consecutive steps with the same big mechanic, which the
 * page draws as one box with its parts in order; a step with none is a block
 * of its own. A big mechanic never runs across a phase heading.
 */
export function inPhases(steps: StepRow[]): { phase: string | null; blocks: Block[] }[] {
  const out: { phase: string | null; blocks: Block[] }[] = [];
  for (const s of [...steps].sort((a, b) => a.sort - b.sort || a.id - b.id)) {
    const p = s.phase?.trim() || null;
    let group = out[out.length - 1];
    if (!group || (p !== null && p !== group.phase)) {
      group = { phase: p, blocks: [] };
      out.push(group);
    }
    const m = s.mech?.trim() || null;
    const last = group.blocks[group.blocks.length - 1];
    if (m && last && last.mech === m) last.steps.push(s);
    else group.blocks.push({ mech: m, steps: [s] });
  }
  return out;
}

/**
 * The ways a big mechanic is played (v350), in the order they first appear:
 * each a tab, named in Thai and English. The first is the guide's own plan
 * (game8's), the one shown until a reader picks another. Empty when the
 * mechanic is played one way only.
 */
export function plansOf(steps: StepRow[]): { plan: string; plan_en: string | null }[] {
  const out: { plan: string; plan_en: string | null }[] = [];
  for (const s of steps) {
    const p = s.plan?.trim();
    if (p && !out.some((x) => x.plan === p)) out.push({ plan: p, plan_en: s.plan_en?.trim() || null });
  }
  return out.length > 1 ? out : [];
}

/**
 * The steps of a big mechanic under one way of playing it: those that belong
 * to it and those every way shares, in order. A plan that is not there (the
 * data changed since the reader chose) falls back to the first.
 */
export function stepsUnder(steps: StepRow[], plan: string | null): StepRow[] {
  const plans = plansOf(steps);
  if (plans.length === 0) return steps;
  const pick = plans.some((p) => p.plan === plan) ? plan : plans[0].plan;
  return steps.filter((s) => !s.plan?.trim() || s.plan.trim() === pick);
}
