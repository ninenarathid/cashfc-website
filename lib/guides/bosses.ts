import art from "./boss-art.json";
import type { NavPhase } from "./navigation";

/**
 * Who a phase is fought against, as a little pixel sprite that idles on the
 * timeline and beside the phase's heading (the owner, 2026-12-14: "ยกเว้นกฏครับ
 * ช่วยทำเป็น pixel art แบบยืนเฉยๆ ไม่กี่เฟรม เอามาใช้กับ timeline" — an exception to
 * the site's rule of the game's own icons only, for these alone — and then
 * "Gen รูป ให้หมดทุกแผนที่เรามีในตอนนี้ ... บอสที่มีแค่ตัวเดียวก็ gen มาแค่ตัวเดียวพอ
 * แต่ถ้าบอสมีหลายตัวเช่น M10S gen มาหลายรูปได้").
 *
 * Drawn through the town's picture pipeline (prompts/guides/, cut by
 * build-guide-bosses.mjs into boss-art.json); a phase with nobody here shows
 * no picture.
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
  valigarmanda: "Valigarmanda",
  "zoraal-ja": "Zoraal Ja",
  "queen-eternal": "Queen Eternal",
  zelenia: "Zelenia",
  necron: "Necron",
  doomtrain: "Doomtrain",
  enuo: "Enuo",
  "guardian-arkveld": "Guardian Arkveld",
  "vamp-fatale": "Vamp Fatale",
  "red-hot": "Red Hot",
  "deep-blue": "Deep Blue",
  "the-tyrant": "The Tyrant",
  lindwurm: "Lindwurm",
  "lindwurm-ii": "Lindwurm (phase 2 form)",
  silkie: "Silkie",
  "gladiator-of-sildih": "Gladiator of Sil'dih",
  "shadowcaster-zeless-gah": "Shadowcaster Zeless Gah",
  shishio: "Shishio",
  gorai: "Gorai the Uncaged",
  moko: "Moko the Restless",
  ketuduke: "Ketuduke",
  lala: "Lala",
  statice: "Statice",
  darya: "Darya the Sea-maid",
  "lone-swordmaster": "Lone Swordmaster",
  "pari-of-plenty": "Pari of Plenty",
  garuda: "Garuda",
  ifrit: "Ifrit",
  titan: "Titan",
  lahabrea: "Lahabrea",
  "ultima-weapon": "The Ultima Weapon",
  "beetle-omega": "Omega",
  "omega-m": "Omega-M",
  "omega-f": "Omega-F",
  "omega-reconfigured": "Omega (reconfigured)",
  "alpha-omega": "Alpha Omega",
  "living-liquid": "Living Liquid",
  "brute-justice": "Brute Justice",
  "cruise-chaser": "Cruise Chaser",
  "alexander-prime": "Alexander Prime",
  "perfect-alexander": "Perfect Alexander",
  fatebreaker: "Fatebreaker",
  "usurper-of-frost": "Usurper of Frost",
  "oracle-of-darkness": "Oracle of Darkness",
  pandora: "Pandora",
  kefka: "Kefka",
  "god-kefka": "God Kefka",
  exdeath: "Exdeath",
  chaos: "Chaos",
  "neo-exdeath": "Neo Exdeath",
  "ultimate-kefka": "Kefka (final form)",
  "ser-adelphel": "Ser Adelphel",
  "ser-grinnaux": "Ser Grinnaux",
  "king-thordan": "King Thordan",
  nidhogg: "Nidhogg",
  "eyes-of-nidhogg": "Eyes of Nidhogg (Right Eye and Left Eye)",
  haurchefant: "Haurchefant",
  "ser-charibert": "Ser Charibert",
  hraesvelgr: "Hraesvelgr",
  "dragon-king-thordan": "Dragon-king Thordan",
};

/**
 * Each guide's phases, by the phase's tag and English name as the guide
 * writes them, in small letters ("p4 twintania and nael", "first part"), or
 * by the tag alone ("p4"). `*` is every other phase of the fight: a fight
 * against one boss names only that. The setup before the pull, an overview
 * and the trash between bosses show nobody unless named.
 */
const GUIDES: Record<string, Record<string, string[]>> = {
  ucob: { p1: ["twintania"], p2: ["nael"], p3: ["bahamut"], p4: ["twintania", "nael"], p5: ["golden"] },
  "ex1-valigarmanda": { "*": ["valigarmanda"] },
  "ex2-zoraal-ja": { "*": ["zoraal-ja"] },
  "ex3-queen-eternal": { "*": ["queen-eternal"] },
  "ex4-zelenia": { "*": ["zelenia"] },
  "ex5-necron": { "*": ["necron"] },
  "ex6-doomtrain": { "*": ["doomtrain"] },
  "ex7-enuo": { "*": ["enuo"] },
  "arkveld": { "*": ["guardian-arkveld"] },
  "m9s": { "*": ["vamp-fatale"] },
  "m10s": {
    "red hot": ["red-hot"],
    "deep blue": ["deep-blue"],
    "both bosses": ["red-hot","deep-blue"],
    "watery grave": ["red-hot","deep-blue"],
    "split arena": ["red-hot","deep-blue"],
    "final part": ["red-hot","deep-blue"],
  },
  "m11s": { "*": ["the-tyrant"] },
  "m12s-1": { "*": ["lindwurm"] },
  "m12s-2": { "*": ["lindwurm-ii"] },
  "sildihn-savage": {
    "boss 1: silkie": ["silkie"],
    "boss 2: gladiator of sil'dih": ["gladiator-of-sildih"],
    "boss 3: shadowcaster zeless gah": ["shadowcaster-zeless-gah"],
  },
  "rokkon-savage": {
    "boss 1: shishio": ["shishio"],
    "boss 2: gorai the uncaged": ["gorai"],
    "boss 3: moko the restless": ["moko"],
  },
  "aloalo-savage": {
    "boss 1: ketuduke": ["ketuduke"],
    "boss 2: lala": ["lala"],
    "boss 3: statice": ["statice"],
  },
  "merchants-tale": {
    "boss 1: darya the sea-maid": ["darya"],
    "boss 2: lone swordmaster": ["lone-swordmaster"],
    "boss 3: pari of plenty": ["pari-of-plenty"],
  },
  "uwu": {
    "p1": ["garuda"],
    "p2": ["ifrit"],
    "p3": ["titan"],
    "p4": ["lahabrea"],
    "p5": ["ultima-weapon"],
  },
  "top": {
    "p1": ["beetle-omega"],
    "p2": ["omega-m","omega-f"],
    "p3": ["omega-reconfigured"],
    "p4": ["omega-reconfigured"],
    "p5": ["omega-m","omega-f"],
    "p6": ["alpha-omega"],
  },
  "tea": {
    "p1": ["living-liquid"],
    "p2": ["brute-justice","cruise-chaser"],
    "p3": ["alexander-prime"],
    "p4": ["perfect-alexander"],
  },
  "fru": {
    "p1": ["fatebreaker"],
    "p2": ["usurper-of-frost"],
    "p3": ["oracle-of-darkness"],
    "p4": ["usurper-of-frost","oracle-of-darkness"],
    "p5": ["pandora"],
  },
  "dmu": {
    "p1": ["kefka"],
    "p2": ["god-kefka"],
    "p3": ["exdeath","chaos"],
    "p4": ["kefka","neo-exdeath"],
    "p5": ["ultimate-kefka"],
  },
  "dsr": {
    "p1": ["ser-adelphel","ser-grinnaux"],
    "p2": ["king-thordan"],
    "p3": ["nidhogg"],
    "p4 eyes": ["eyes-of-nidhogg"],
    "p4 saving haurchefant": ["haurchefant","ser-charibert"],
    "p5": ["king-thordan"],
    "p6": ["nidhogg","hraesvelgr"],
    "p7": ["dragon-king-thordan"],
  },
};

const ART = art as Record<string, { src: string; w: number; h: number; frames: number }>;
const NOBODY = /overview|trash|^setup$|เตรียมตัว/i;

export function bossesOf(slug: string, phase: Pick<NavPhase, "id" | "tag" | "name" | "name_en"> | null | undefined): Boss[] {
  const map = GUIDES[slug];
  if (!map || !phase) return [];
  const name = (phase.name_en ?? phase.name).trim().toLowerCase();
  const tag = phase.tag?.toLowerCase() ?? "";
  const ids = map[[tag, name].filter(Boolean).join(" ")] ?? (tag ? map[tag] : undefined)
    ?? (phase.id === "prep" || NOBODY.test(name) || NOBODY.test(phase.name) ? undefined : map["*"]);
  return (ids ?? []).filter((id) => ART[id]).map((id) => ({ id, name: NAMES[id] ?? id, ...ART[id] }));
}
