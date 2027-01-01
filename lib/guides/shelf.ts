import { EXPANSIONS, SHELF_LABEL, shelfKindOf, type GuideRow } from "./index";

/** The index doesn't need each guide's unlock pictures, macros or cheatsheet. */
export const SHELF_COLUMNS = "id, slug, name, short, expansion, category, patch, content_key, published, sort";
export type ShelfGuide = Pick<GuideRow,
  "id" | "slug" | "name" | "short" | "expansion" | "category" | "patch" | "content_key" | "published" | "sort"
>;

export function expansionsOf(rows: ShelfGuide[]) {
  const present = new Set(rows.map(g => g.expansion));
  return [...new Set([...EXPANSIONS, ...present])].filter(x => present.has(x));
}

/** A guide can also be a free-form title, without a boss, duty or short code. */
export function cardText(g: ShelfGuide) {
  const [boss, ...rest] = g.name.split(/\s+·\s+/);
  return {
    badge: g.short === "Arkveld" ? "ARK" : g.short,
    title: boss.replace(/ \(Ultimate\)$/i, ""),
    detail: rest.join(" · ").replace(/ \((Savage|Extreme)\)$/i, "") || g.expansion,
  };
}

const normalize = (text: string) => text.toLowerCase().replace(/['’]/g, "").replace(/[-_\s]+/g, "");

export function matchesGuide(g: ShelfGuide, query: string) {
  const fields = [g.short, g.slug, g.name, g.expansion, SHELF_LABEL[shelfKindOf(g)],
    g.patch && `Patch ${g.patch}`, g.content_key?.split(":")[1]];
  const index = normalize(fields.filter(Boolean).join("|"));
  return query.trim().split(/\s+/).every(word => index.includes(normalize(word)));
}

/** 7.05 comes before 7.2. EX2 and EX1 share a patch. */
const byPatch = (a: ShelfGuide, b: ShelfGuide) =>
  (parseFloat(b.patch ?? "") || 0) - (parseFloat(a.patch ?? "") || 0);

export function newestFirst(a: ShelfGuide, b: ShelfGuide) {
  return byPatch(a, b) || b.sort - a.sort || a.name.localeCompare(b.name);
}

export interface Tier {
  key: string;
  expansion: string;
  patch: string | null;
  name: string;
  guides: ShelfGuide[];
}

export function savageTiers(rows: ShelfGuide[]): Tier[] {
  const groups = new Map<string, Tier>();
  // Ascending floor / phase order within each patch, unlike Extreme.
  const floors = rows.filter(g => shelfKindOf(g) === "savage");
  for (const g of floors.sort((a, b) => byPatch(a, b) || a.sort - b.sort)) {
    const key = `${g.expansion}-${g.patch ?? ""}`;
    if (!groups.has(key)) {
      // "Vamp Fatale · AAC Heavyweight M1 (Savage)" → "AAC Heavyweight".
      const name = g.name.match(/(?:^|·\s*)([^·]+?)\s+M\d+\s+\(Savage\)$/i)?.[1]?.trim();
      groups.set(key, { key, expansion: g.expansion, patch: g.patch, name: name || g.expansion, guides: [] });
    }
    groups.get(key)!.guides.push(g);
  }
  return [...groups.values()];
}

/** Only ids are kept on the device. Resolve them against today's visible guides. */
const RECENT = "cashfc_recent_guides";
export function recentGuideIds(): number[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(RECENT) ?? "[]");
    return Array.isArray(ids) ? ids.filter(Number.isSafeInteger) : [];
  } catch { return []; }
}

export function rememberGuide(id: number) {
  const ids = [id, ...recentGuideIds().filter(other => other !== id)].slice(0, 12);
  try { localStorage.setItem(RECENT, JSON.stringify(ids)); } catch { /* private browsing */ }
}
