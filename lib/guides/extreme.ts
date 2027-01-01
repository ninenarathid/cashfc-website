import type { Seat, StepRow } from "./index";
import index from "./extremeIndex.json";
import raids from "./raidIndex.json";

export type Spot = [number, number];
export type Spots = Record<string, Spot>;
export interface Layer {
  n: number;
  aspect: number;
  spots: Spots;
  party?: boolean;
}
export interface Beat {
  id: number | string;
  title?: string;
  focus?: string;
  turn?: number;
  spots?: Spots;
  via?: Spot[] | Record<string, Spot[]>;
}
export interface Branch {
  label: string;
  frames: Beat[];
}
export interface Chapter {
  layers: Record<string, Layer>;
  lessons: Record<number, Branch[]>;
}
export interface Stage extends Beat {
  aspect: number;
  spots: Spots;
  title: string;
  n: number;
}
const keys: Record<string, Record<number, string>> = index;
const routes: Record<string, Record<number, { mech: string; ids: number[] }>> = raids;

// Some blocks also contain standalone reminders, role charts or other
// strategies. Keep those original diagrams accessible on their own pages.
export function hasRaidPlan(slug: string, first: StepRow, step: StepRow) {
  const route = routes[slug]?.[first.sort];
  return !!route && route.mech === first.mech && (first === step || route.ids.includes(step.sort));
}

export function hasExtremePlan(slug: string, first: Pick<StepRow, "sort" | "mech">) {
  return !!first.mech && keys[slug]?.[first.sort] === first.mech;
}

export const local = (value: string, lang: string) => {
  const [th, en] = value.split("|");
  return lang === "en" && en ? en : th;
};

export function isRotation(slug: string, first: number) {
  return slug === "ex5-necron" && first === 28;
}

// Crop Rotation changes the starting position, keeping the cycle intact.
// The final hit takes its positions from the appropriate partner/group layer.
export function rotateAttacks(branches: Branch[], order: number[], start: number, pairs: boolean) {
  return order.map((_, i) => {
    const key = order[(i + start) % 4];
    const final = i === 3;
    const attack = branches[Number(final && pairs)].frames[key];
    const title = attack
      .title!.split("|")
      .map((part, k) => part + (final ? (pairs ? (k ? " + pairs" : " + คู่") : " + 4:4") : ""))
      .join("|");
    return { ...attack, title };
  });
}

export function chooseBranch(chapter: Chapter, steps: StepRow[], step: StepRow) {
  const variants = chapter.lessons[steps[0].sort];
  if (steps[0].sort === 31 && steps.some((s) => s.sort === 37 && s.plan) && variants.length === 3) return 2;
  // A named layer can borrow another step's arena for setup. Prefer the
  // actual numbered diagram, including when the first option is step two.
  const exact = variants.findIndex((b) => b.frames.some((f) => f.id === step.sort));
  if (exact >= 0) return exact;
  return Math.max(
    0,
    variants.findIndex((b) => b.frames.some((f) => chapter.layers[f.id].n === step.sort)),
  );
}

/** Match a condition to its authored reader step, independently of animation time.
 * Only numbered frames in this block identify pages. For example, both
 * Overdraught routes start on "ready", which borrows the 8-orb background. */
export function branchStep(
  slug: string, steps: StepRow[], index: number, variants: Branch[], from: number, to: number, axis?: number,
) {
  const first = steps[0].sort;
  const current = steps[index].sort;
  const position = (sort: Beat["id"]) => {
    const target = steps.findIndex((s) => s.sort === sort);
    return target < 0 ? index : target;
  };
  const route = variants[to].frames;
  if (slug === "ex6-doomtrain") {
    // Turret side, train attack and orb count are three independent choices.
    if (first === 13) return position(route.at(axis === 0 ? 0 : axis === 1 ? -3 : -1)!.id);
    if (first === 4 || first === 8) return position(first + 3);
    if (first === 52 || first === 62) return current === 60 || current === 66 ? index : 0;
  }
  // The last diagram distinguishes both the shape and number of healers.
  if (slug === "ex7-enuo" && first === 3) return position(route.at(-1)!.id);
  if (slug === "arkveld" && first === 4) return position(route.at(-1)!.id);

  // Preserve the corresponding beat across parallel examples. Ignore
  // common setup/resolution steps and diagrams borrowed from other blocks.
  const routes = variants.map((b) => b.frames.map((f) => f.id));
  const alternatives = routes.map((ids) => ids.filter((id) =>
    steps.some((s) => s.sort === id) && !routes.every((r) => r.includes(id)),
  ));
  const next = alternatives[to];
  if (!next.length) return index;
  const beat = Math.max(0, alternatives[from].indexOf(current));
  return position(next[Math.min(beat, next.length - 1)]);
}

export function stages(chapter: Chapter, steps: StepRow[], frames: Beat[], lang: string): Stage[] {
  return frames.map((f) => {
    const layer = chapter.layers[f.id];
    const s = steps.find((step) => step.sort === layer.n);
    const name = lang === "en" ? s?.name_en || s?.name : s?.name;
    const title = f.title ? local(f.title, lang) : (name ?? steps[0].mech ?? "");
    // The reader has already narrowed alliance spots to the selected party.
    const spots = layer.party && s ? Object.fromEntries(
      Object.entries(s.spots).flatMap(([seat, spot]) => spot.at?.length === 1 ? [[seat, spot.at[0]]] : []),
    ) : f.spots ?? layer.spots;
    return { ...layer, ...f, spots, title: title.replace(/[①-⑳](?:-\d+)? *:?[ ]*/g, "").trim() };
  });
}

const groupOf = (seat: Seat) => (seat.endsWith("T") ? "T" : seat[0]);
export function focused(stage: Stage, seat: Seat) {
  const { focus, spots } = stage;
  if (focus && spots[focus]) return focus;
  if (spots[seat]) return seat;
  if (spots.P) return "P";
  if (spots[groupOf(seat)]) return groupOf(seat);
  return "";
}

export function pathFor(from: Spots, stage: Stage, key: string, selected: string): Spot[] {
  const end = stage.spots[key];
  const source = from[key] ?? from.P ?? (key.length === 2 ? from[groupOf(key as Seat)] : undefined);
  if (!source) return [end];
  const middle = Array.isArray(stage.via) ? (key === selected ? stage.via : undefined) : stage.via?.[key];
  return [source, ...(middle ?? []), end];
}

// Travel at a consistent speed along the authored polyline, even if its
// bridge or turn contains several short segments.
export function along(points: Spot[], t: number, aspect: number): Spot {
  if (t <= 0) return points[0];
  if (t >= 1) return points[points.length - 1];
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], (y - points[i][1]) * aspect));
  let left = lengths.reduce((a, b) => a + b, 0) * t;
  for (let i = 0; i < lengths.length; i++) {
    if (lengths[i] && left < lengths[i]) {
      const u = left / lengths[i];
      return [points[i][0] * (1 - u) + points[i + 1][0] * u, points[i][1] * (1 - u) + points[i + 1][1] * u];
    }
    left -= lengths[i];
  }
  return points[points.length - 1];
}
