import art from "./boss-art.json";

/**
 * Who a phase is fought against, as a little pixel sprite that idles on the
 * timeline and beside the phase's heading (the owner, 2026-12-14: "ยกเว้นกฏครับ
 * ช่วยทำเป็น pixel art แบบยืนเฉยๆ ไม่กี่เฟรม เอามาใช้กับ timeline" — an exception to
 * the site's rule of the game's own icons only, for these alone).
 *
 * Drawn through the town's picture pipeline (prompts/guides/, cut by
 * build-guide-bosses.mjs into boss-art.json); a phase with nobody here shows
 * no picture, which is every guide but those listed.
 */
export interface Boss {
  id: string;
  name: string;
  src: string;
  /** One frame's size in the sprite's own pixels; the picture is `frames` of them in a row. */
  w: number;
  h: number;
  frames: number;
}

const NAMES: Record<string, string> = {
  twintania: "Twintania",
  nael: "Nael deus Darnus",
  bahamut: "Bahamut Prime",
  golden: "Golden Bahamut",
};

/** By the guide's slug and the phase's P number. */
const PHASES: Record<string, Record<number, string[]>> = {
  ucob: { 1: ["twintania"], 2: ["nael"], 3: ["bahamut"], 4: ["twintania", "nael"], 5: ["golden"] },
};

const ART = art as Record<string, { src: string; w: number; h: number; frames: number }>;

export function bossesOf(slug: string, phase: number | null): Boss[] {
  if (phase === null) return [];
  return (PHASES[slug]?.[phase] ?? [])
    .filter((id) => ART[id])
    .map((id) => ({ id, name: NAMES[id] ?? id, ...ART[id] }));
}
