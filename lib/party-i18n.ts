import type {
  ContentKind, LengthUnit, LootRule, Party, PayOn, ProgressAt, Shape,
} from "@/lib/party";
import {
  KIND_LABEL, LOOT_LABEL, endsAt, fmtDay, fmtLength, fmtTime, headcount,
  minutesToFood, timeIsEstimate,
} from "@/lib/party";
import type { Key } from "@/lib/i18n";

/**
 * The party model, said in the reader's language.
 *
 * Kept out of lib/party.ts, which is the model and has no business knowing
 * about a dictionary — the seat arithmetic is the same in both languages, and
 * a model that imports a React context cannot be tested or used on a server.
 *
 * What is translated and what is not follows one rule: the game's vocabulary
 * stays as it is, and the site's own words are translated. "Savage", "A2C",
 * "L to R", "FFA", "Tank" are what the FC says out loud in either language and
 * a Thai rendering of them would be a word nobody uses. The sentences
 * *explaining* those — what L to R means, what a Prog night is asking for — are
 * this site talking, and are worth reading in Thai.
 */

type T = (k: Key, vars?: Record<string, string | number>) => string;

/* ── how many, and in what arrangement ───────────────────────────────────── */

const SHAPE_KEY: Record<Exclude<Shape, "open">, Key> = {
  light: "pf.shapeLight",
  full: "pf.shapeFull",
  // A headcount and nothing said about who plays what. Said differently from
  // the party of the same size, because the difference is the whole point:
  // one is a composition and the other is how many are coming.
  four: "pf.shapeFour",
  eight: "pf.shapeEight",
  alliance: "pf.shapeAlliance",
};

/**
 * What "no seats" means, which depends on why there are none.
 *
 * The same three situations lib/party.ts distinguishes, for the same reason:
 * PvP genuinely cannot be entered as a party, a hunt train is a party with no
 * roles, and a photo shoot is not a party at all.
 */
/**
 * "3/8 คน" — who is in it rather than how big it is.
 *
 * The size on its own was the line people were reading as progress, and next
 * to a grid showing one flexible player hovering over four seats it read as a
 * party nearly full. The count says the thing that was being guessed at.
 *
 * A party with no seats keeps its own words: "no fixed party" is what it is,
 * and "3/0" would be arithmetic about nothing.
 */
export const headSay = (
  p: Party, kind: ContentKind | undefined, t: T, queueIn?: number,
): string => {
  const { here, seats, spare } = headcount(p);
  if (!seats) return shapeSay(p.shape, kind, t, queueIn);
  const n = t("pf.headcount", { n: String(here), of: String(seats) })
    + (spare ? ` · ${t("pf.spareN", { n: spare })}` : "");
  // A headcount shape still has to say the seats mean nothing, which is the
  // whole difference between it and the party of the same size.
  return p.shape === "four" || p.shape === "eight"
    ? `${n} · ${t("pf.anyJobShort")}` : n;
};

/**
 * `queueIn` first, because it is the narrower fact.
 *
 * "Everyone queues separately" is true of Crystalline Conflict and false of
 * Frontline, and both are PvP — the kind cannot tell them apart. Content that
 * says how many the game lets in at once has answered the question already.
 */
export const shapeSay = (
  shape: Shape, kind: ContentKind | undefined, t: T, queueIn?: number,
): string => (
  shape !== "open" ? t(SHAPE_KEY[shape])
    : queueIn ? t("pf.inPartiesOf", { n: queueIn })
      : kind === "pvp" ? t("pf.openPvp")
        : kind === "community" ? t("pf.openCommunity")
          : t("pf.openNone")
);

/* ── how far in ──────────────────────────────────────────────────────────── */

const PROGRESS_KEY: Record<ProgressAt, Key> = {
  fresh: "pf.progFreshWhy",
  prog: "pf.progProgWhy",
  a2c: "pf.progA2cWhy",
  farm: "pf.progFarmWhy",
};

/** The rung's own name stays English; what it asks of you does not. */
export const progressHelp = (at: ProgressAt, t: T): string => t(PROGRESS_KEY[at]);

/* ── what a party is for ─────────────────────────────────────────────────── */

/**
 * The kind, in the reader's language where it is a phrase rather than a name.
 *
 * Almost all of them are the game's own vocabulary and stay: Savage, Treasure
 * hunt, FATE farm, Criterion. "Find Mentor" is not something the game calls
 * anything — it is this site describing an evening — so it is translated, the
 * same rule the rest of the page follows.
 */
export const kindSay = (kind: ContentKind | undefined, t: T): string =>
  kind === "mentor" ? t("party.kindMentor")
    // Not the game's word either: the Duty Finder just calls these Trials, and
    // "legacy" is this site saying which ones it means.
    : kind === "legacy" ? t("party.kindLegacy")
      : kind ? KIND_LABEL[kind] : "";

/* ── how long ────────────────────────────────────────────────────────────── */

/**
 * The length, said the way the party said it.
 *
 * Three units and three different sentences. Hours and food are lengths and
 * read as one; runs is a count, and rendering it as the minutes the board
 * privately assumed would be putting a number in the party's mouth that it
 * deliberately declined to give.
 */
export function lengthSay(
  p: { lengthMinutes: number; lengthUnit: LengthUnit; runs?: number }, t: T,
): string {
  // Not a length: a map night ends when the maps do, and the listing already
  // says how many each. There is no number here to render.
  if (p.lengthUnit === "maps") return t("pf.untilMapsDone");
  if (p.lengthUnit === "runs") {
    const n = p.runs ?? 1;
    return t("pf.nRuns", { n });
  }
  if (p.lengthUnit === "food") {
    const f = minutesToFood(p.lengthMinutes);
    return t("pf.nFood", { n: Number.isInteger(f) ? f : f.toFixed(1) });
  }
  return fmtLength(p.lengthMinutes);
}

/**
 * Why a length is a guess, said in the words that fit this evening.
 *
 * Two different reasons wear the same tilde, and they are not interchangeable.
 * A treasure night ends when the maps are done and nobody controls how many
 * portals open. A party counted in runs declined to name an end time on
 * purpose. One sentence for both had every runs party explaining itself with a
 * sentence about treasure maps.
 *
 * Undefined where the length is a plan somebody made and can be held to.
 */
export function whyEstimate(
  p: { lengthUnit: LengthUnit }, kind: ContentKind | undefined, t: T,
): string | undefined {
  if (timeIsEstimate(kind)) return t("party.estimateWhy");
  if (p.lengthUnit === "runs") return t("pf.runsWhy");
  return undefined;
}

/**
 * The whole date and time, spelled out: "Fri 11/09 · 20:00 → 22:00".
 *
 * The board says "in 3 hours" and the group heading says which day, both of
 * which are the right answers to the questions people usually have. Neither is
 * the answer to "what exactly am I writing in the Discord post", and working it
 * back out of a relative time is the arithmetic nobody wants to do twice.
 *
 * No end where the party never claimed one — a run count and a map night are
 * both open-ended on purpose, and an arrow to a made-up time would undo that.
 */
export function whenFull(
  p: { startsAt: string; lengthMinutes: number; lengthUnit: LengthUnit },
): string {
  const from = `${fmtDay(p.startsAt)} · ${fmtTime(p.startsAt)}`;
  if (p.lengthUnit === "runs" || p.lengthUnit === "maps") return from;
  return `${from} → ${fmtTime(endsAt(p))}`;
}

/* ── who gets what ───────────────────────────────────────────────────────── */

const LOOT_KEY: Record<LootRule, Key> = {
  ltr: "pf.lootLtrWhy",
  ffa: "pf.lootFfaWhy",
  merc: "pf.lootMercWhy",
  book: "pf.lootBookWhy",
  owner: "pf.lootOwnerWhy",
};

export const lootHelp = (rule: LootRule, t: T): string => t(LOOT_KEY[rule]);

/**
 * The rule's name.
 *
 * Four of the five are what people type in Discord and stay as they are. The
 * fifth is a sentence rather than a handle — nobody says "owner" out loud, they
 * say "the map owner keeps it" — so it is the one that gets translated.
 */
export const lootSay = (rule: LootRule, t: T): string =>
  rule === "owner" ? t("party.lootOwner") : LOOT_LABEL[rule];

const PAY_KEY: Record<PayOn, Key> = {
  clear: "party.payClear",
  mount: "party.payMount",
  both: "party.payBoth",
};

export const payOnSay = (on: PayOn, t: T): string => t(PAY_KEY[on]);

/** "Mercenary · 2,000,000 gil เมื่อได้ rare mount" — the whole line. */
export function lootLine(
  l: { rule: LootRule; pay?: number; payOn?: PayOn } | undefined, t: T,
): string | null {
  if (!l) return null;
  if (l.rule !== "merc") return lootSay(l.rule, t);
  const when = l.payOn ? ` ${payOnSay(l.payOn, t)}` : "";
  if (!l.pay) return `${LOOT_LABEL.merc}${when}`;
  return `${LOOT_LABEL.merc} · ${l.pay.toLocaleString("en-US")} gil${when}`;
}
