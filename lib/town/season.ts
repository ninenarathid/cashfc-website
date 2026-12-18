/**
 * The seasons of Cash Town by the real calendar, starting with winter (the owner, 2026-12-18: "ช่วยทำ บรรยากาศ ฤดูหนาว
 * ให้ทั้งเกม", then "เริ่มทำบรรยากาศหน้าหนาวตามที่แนะนำ"): a look over every map, never a rule of the game. Nothing here
 * opens, closes, grows or sells anything; it says how wintry the town looks at a moment, and every screen says the same.
 *
 * - **winter**: 15 December to 15 January in Bangkok, coming on over two days and going over two (`winterAt`, 0 to 1).
 * - **snow**: in spells, the same on every screen at the same moment: each hour of the clock has its own (some none),
 *   eased into the next; more of it late at night and before dawn, least in the afternoon (`snowAt`). The weather is
 *   still Bangkok's: where it really rains, it rains, and the snow waits (the town's draw, not here).
 * - **cold**: how plainly breath shows, by the hour (`coldAt`).
 * - **light**: the hour's colour made a winter's, cooler, greyer and brighter while it snows (`winterTint`).
 *
 * Pure: nothing here reads a clock; `now` is always handed in.
 */

const BKK = 7 * 3_600_000;
const DAY = 86_400_000;
/** How long the season takes to come on, and to go. */
const RAMP = 2 * DAY;

/** The winter of the year that holds `now`: from 15 December, 00:00 Bangkok, until 16 January, 00:00 (so all of the 15th). */
export function winterSpan(year: number): { from: number; until: number } {
  return { from: Date.UTC(year, 11, 15) - BKK, until: Date.UTC(year + 1, 0, 16) - BKK };
}

/** How wintry the town is at a moment: 0 out of season, 1 in the depth of it, between the two as it comes and goes. */
export function winterAt(now: number): number {
  const y = new Date(now + BKK).getUTCFullYear();
  for (const year of [y - 1, y]) {
    const { from, until } = winterSpan(year);
    if (now >= from && now < until) return Math.max(0, Math.min(1, (now - from) / RAMP, (until - now) / RAMP));
  }
  return 0;
}

/** A number from 0 to 1 that is an hour's own, the same on every screen. */
function hourChance(hour: number): number {
  let h = Math.imul(hour ^ 0x5bd1e995, 0x85ebca6b) ^ Math.imul(hour + 7919, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** The hour of the day in Bangkok of an hour counted from 1970. */
const bangkokHour = (hour: number) => (((hour + 7) % 24) + 24) % 24;

/** How hard it may snow in an hour of the day: most late at night and before dawn, least in the afternoon. */
export function snowBand(bkkHour: number): number {
  return bkkHour >= 23 || bkkHour < 7 ? 1 : bkkHour < 11 ? 0.75 : bkkHour < 16 ? 0.5 : 0.8;
}

/** A clock hour's spell: none in about one hour in six, a flurry to a fall in the rest. */
function spell(hour: number): number {
  const k = hourChance(hour);
  if (k < 0.17) return 0;
  return (0.25 + 0.75 * ((k - 0.17) / 0.83) ** 1.4) * snowBand(bangkokHour(hour));
}

/**
 * How hard it snows at a moment, 0 to 1, for a winter of `winter` (0 to 1): each hour's spell eased into the next, so
 * that a fall comes on and dies away over the best part of an hour, and is the same on every screen.
 */
export function snowAt(now: number, winter: number): number {
  if (winter <= 0) return 0;
  const hours = now / 3_600_000, i = Math.floor(hours), f = hours - i, e = f * f * (3 - 2 * f);
  const a = spell(i), b = spell(i + 1);
  return winter * (a + (b - a) * e);
}

/** How plainly breath shows in the cold, 0 to 1: all night and morning, faint in the afternoon's warmth. */
export function coldAt(now: number, winter: number): number {
  if (winter <= 0) return 0;
  const m = (((now + BKK) % DAY) + DAY) % DAY / 60_000;
  // (eased between the hours, as the light is: no step at the turn of one)
  const keys: Array<[number, number]> = [[0, 1], [9 * 60, 1], [11 * 60, 0.45], [15 * 60, 0.35], [18 * 60, 0.8], [20 * 60, 1], [24 * 60, 1]];
  let j = 0;
  while (j < keys.length - 2 && keys[j + 1][0] <= m) j++;
  const [m0, c0] = keys[j], [m1, c1] = keys[j + 1];
  return winter * (c0 + (c1 - c0) * ((m - m0) / (m1 - m0)));
}

/** The winter's day light, multiplied into the hour's own: a touch cooler and bluer. */
const COOL: [number, number, number] = [236, 243, 255];
/** Under falling snow: a greyer, bluer light. */
const SNOW_SKY: [number, number, number] = [198, 208, 234];

/**
 * The hour's colour (lib/town/daylight's `tint`, multiplied over the town) made a winter's: cooler by the winter's
 * strength, and greyer and bluer while it snows. Night keeps its own dark; it only turns a little colder.
 */
export function winterTint(tint: readonly [number, number, number], winter: number, snow: number): [number, number, number] {
  const w = Math.max(0, Math.min(1, winter)), f = Math.max(0, Math.min(1, snow));
  const out = [0, 1, 2].map((i) => {
    const cool = 1 + (COOL[i] / 255 - 1) * w * 0.8, sky = 1 + (SNOW_SKY[i] / 255 - 1) * f * 0.9;
    return Math.round(Math.min(255, tint[i] * cool * sky));
  });
  return out as [number, number, number];
}
