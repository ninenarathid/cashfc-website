import { inLang, inPhases, type Block, type StepRow } from "./index";

/**
 * The way through a fight: its phases and, in each, its mechanics, each with
 * an address on the page (the owner, 2026-12-14, from a member's ask for a
 * table of contents: "ถ้าอยากดูแค่ Phase นึง ... ไปอ่านแค่บาง Mech").
 *
 * Nothing here is stored: the addresses come from the names already written,
 * so every guide has them, and a link somebody shares (#p3, #akh-morn) reads
 * the same tomorrow unless the guide's own words change.
 */
export interface NavMech {
  /** The element id, and the link's #. */
  id: string;
  /** The number the page draws beside it. */
  n: number;
  name: string;
  name_en: string | null;
}

export interface NavPhase {
  id: string;
  /** "P3" for a phase so named; null for the rest, which go by their name. */
  tag: string | null;
  /** The P number, for whatever is kept per phase (the bosses' pictures). */
  num: number | null;
  /** The name without its "P3 ": "Bahamut Prime". The whole name where there is no tag. */
  name: string;
  name_en: string | null;
  mechs: NavMech[];
}

/**
 * Ids the page already uses, which a mechanic must not take: the folds and
 * their bodies (a # of a fold's name opens it), the end of the fight the
 * timeline watches for, and the site's own.
 */
const TAKEN = [
  "rewards", "rewards-body", "talk", "cheatsheet", "cheatsheet-body", "macro", "macro-body",
  "needs", "needs-body", "unlock", "unlock-body", "guide-intro", "guide-parts", "guide-steps-end", "site-theme",
];

const PHASE = /^\s*P(\d{1,2})\b[\s:.\-–—]*/i;
const PREP = /เตรียมตัว|^\s*prep/i;

/** Latin letters and digits only, joined by "-"; empty for a name in Thai alone. */
export function anchorOf(s: string | null | undefined): string {
  return (s ?? "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48).replace(/-+$/g, "");
}

/** The phases' own name, Thai and English, as the page heads them. */
const phaseName = (blocks: Block[], phase: string | null) => ({ th: phase ?? "", en: blocks[0]?.steps[0]?.phase_en?.trim() || null });

/**
 * Every phase and mechanic of a guide, in reading order, numbered as the page
 * numbers them, each given an id no other part of the page has.
 *
 * A phase named "P3 …" is #p3 (a second "P4" in the same fight, as DSR has,
 * #p4-2); the preparation before the pull is #prep; any other is #phase-<n>,
 * n its place on the page. A mechanic is its English name made into an
 * address (#akh-morn), its Thai one where it has no English, #mech-<n> where
 * neither gives a letter; the same name twice takes -2, -3.
 */
export function guideNav(steps: StepRow[]): NavPhase[] {
  const used = new Set(TAKEN);
  const claim = (want: string) => {
    let id = want, k = 2;
    while (used.has(id)) id = `${want}-${k++}`;
    used.add(id);
    return id;
  };
  let n = 0;
  return inPhases(steps).map((group, gi) => {
    const { th, en } = phaseName(group.blocks, group.phase);
    const m = PHASE.exec(th) ?? (en ? PHASE.exec(en) : null);
    const num = m ? Number(m[1]) : null;
    const prep = !m && (PREP.test(th) || (en !== null && PREP.test(en)));
    const id = claim(m ? `p${num}` : prep ? "prep" : `phase-${gi + 1}`);
    const strip = (s: string) => (m ? s.replace(PHASE, "").trim() || s.trim() : s.trim());
    const mechs = group.blocks.map((b): NavMech => {
      const first = b.steps[0];
      const name = b.mech ?? first.name;
      const nameEn = (b.mech ? first.mech_en : first.name_en)?.trim() || null;
      const num2 = ++n;
      return { id: claim(anchorOf(nameEn) || anchorOf(name) || `mech-${num2}`), n: num2, name, name_en: nameEn };
    });
    return { id, tag: m ? `P${num}` : null, num, name: strip(th), name_en: en ? strip(en) : null, mechs };
  });
}

/**
 * The guide's pages (the owner, 2026-12-14: "ช่วยแยกหน้าเป็นหน้าย่อยๆ"): the
 * overview, -1, at the guide's own address, and a page a phase at ?p=<its id>.
 */
export function partHref(slug: string, nav: NavPhase[], part: number): string {
  const base = `/guides/${encodeURIComponent(slug)}`;
  return part >= 0 && nav[part] ? `${base}?p=${encodeURIComponent(nav[part].id)}` : base;
}

/** Which page ?p= asks for: a phase's place, or -1 (the overview) for nothing or anything not this guide's. */
export function partOf(nav: NavPhase[], p: string | null): number {
  return p ? nav.findIndex((x) => x.id === p) : -1;
}

/** A phase's label on the timeline: its tag, or its name. */
export function phaseLabel(p: NavPhase, lang: string): string {
  return p.tag ?? inLang(lang, p.name, p.name_en);
}

/** Keep the phase index from the original guide even when the search skips phases. */
export function findMechanics(nav: NavPhase[], query: string) {
  const clean = (s: string) => s.toLowerCase().replace(/['’]/g, "").replace(/[\s-]+/g, "");
  const words = query.trim().split(/\s+/).map(clean);
  return nav.map((phase, part) => {
    const group = [phase.tag, phase.name, phase.name_en].filter(Boolean).join("|");
    const mechs = phase.mechs.filter(m => {
      const index = clean([group, m.name, m.name_en].join("|"));
      return words.every(w => index.includes(w) || (/^#?\d+$/.test(w) && m.n === Number(w.replace("#", ""))));
    });
    return { phase, part, mechs };
  }).filter(group => group.mechs.length);
}

/**
 * Which mechanic a reader is at, from the ids passed so far: the index of the
 * phase and of the mechanic in it, or null before the first.
 */
export function placeOf(nav: NavPhase[], id: string | null): { phase: number; mech: number } | null {
  if (!id) return null;
  for (let p = 0; p < nav.length; p++) {
    if (nav[p].id === id) return { phase: p, mech: -1 };
    const k = nav[p].mechs.findIndex((x) => x.id === id);
    if (k >= 0) return { phase: p, mech: k };
  }
  return null;
}

/**
 * An address from the URL's # as given, decoded with care: anything that is
 * not one of this guide's ids is nothing (a # is somebody else's text).
 */
export function idFromHash(nav: NavPhase[], hash: string): string | null {
  let h = hash.replace(/^#/, "");
  try { h = decodeURIComponent(h); } catch { return null; }
  if (!h || h.length > 64) return null;
  return nav.some((p) => p.id === h || p.mechs.some((x) => x.id === h)) ? h : null;
}
