import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SEATS, inPhases, stepsUnder, type StepRow, type Ref } from "./index";
import {
  along,
  branchStep,
  chooseBranch,
  focused,
  hasExtremePlan,
  pathFor,
  rotateAttacks,
  stages,
  type Chapter,
} from "./extreme";
import { defaultOverdraught, readerStep, withExtraCue } from "./extremeCues";
import source from "./extremePlans.json";
import clips from "./extremeTells.json";

const chapters = source as unknown as Record<string, Chapter>;
// The second and third Bloom/Sync examples and later phases can have
// different reader anchors. Exercise each entry, including repeat casts.
const planned: Record<string, number[]> = {
  "ex7-enuo": [3, 12, 15, 17, 19, 21, 30, 34, 44, 48],
  "ex6-doomtrain": [2, 4, 8, 13, 28, 34, 44, 52, 62],
  arkveld: [3, 4, 8, 9, 13, 32, 41], // Clamorous Chase has a separate numbered player
  "ex5-necron": [3, 6, 7, 10, 15, 19, 25, 28, 42, 50],
  "ex4-zelenia": [3, 6, 16, 21, 24, 31, 35, 40, 51, 55, 44],
  "ex3-queen-eternal": [2, 7, 16, 19, 22, 24, 31, 39, 48, 54, 60],
  "ex2-zoraal-ja": [3, 10, 20, 28, 39, 42, 46, 55, 15],
  "ex1-valigarmanda": [2, 6, 10, 16, 23, 29, 32, 36, 41, 44, 33, 49],
};

function rows(slug: string): StepRow[] {
  const data = JSON.parse(readFileSync("scripts/guides/data/" + slug + ".json", "utf8"));
  return data.steps.map((s: StepRow & { en: { name?: string } }, i: number) => ({
    ...s,
    sort: i + 1,
    refs: s.refs ?? [],
    name_en: s.en?.name ?? null,
  }));
}

describe("Reading by condition", () => {
  it.each([
    ["ex6-doomtrain", 2, [2, 3]],
    ["ex6-doomtrain", 28, [29, 30]],
    ["ex1-valigarmanda", 6, [6, 7, 8]],
    ["ex1-valigarmanda", 33, [33, 34, 35]],
    ["ex4-zelenia", 3, [3, 4]],
    ["ex5-necron", 10, [11, 12, 13, 14]],
    ["ex7-enuo", 3, [7, 8, 9, 10]],
    ["ex7-enuo", 15, [15, 16]],
    ["ex3-queen-eternal", 2, [3, 4, 5]],
    ["ex2-zoraal-ja", 3, [6, 5]],
    ["arkveld", 13, [14, 13]],
  ] as const)("selects the matching page in both directions for %s #%i", (slug, first, targets) => {
    const steps = inPhases(rows(slug)).flatMap((p) => p.blocks).find((b) => b.steps[0].sort === first)!.steps;
    const chapter = chapters[slug];
    const variants = chapter.lessons[first];
    for (const [from, sort] of targets.entries()) {
      const index = steps.findIndex((s) => s.sort === sort);
      expect(chooseBranch(chapter, steps, steps[index])).toBe(from);
      for (const [to, expected] of targets.entries()) {
        for (const at of [0, index]) {
          expect(steps[branchStep(slug, steps, at, variants, from, to)].sort).toBe(expected);
        }
      }
    }
  });

  it("keeps the orb count, caption and credited footage together throughout Doomtrain", () => {
    const slug = "ex6-doomtrain";
    const guide = rows(slug);
    for (const [first, sorts] of [[4, [7]], [8, [11]], [52, [52, 60]], [62, [62, 66]]] as const) {
      for (const choice of [0, 1]) {
        const pairs = first < 13 ? choice === 1 : choice === 0;
        for (const n of sorts) {
          const page = readerStep(slug, guide[n - 1], guide, choice);
          expect(page.refs[0].url).toBe(clips[pairs ? "ex6-28" : "ex6-108"].ref);
          if (n !== first) {
            expect(page.name).toContain(pairs ? "stack คู่" : "spread");
            if (choice === defaultOverdraught(slug, first)) expect(page.name).toBe(guide[n - 1].name);
          }
        }
      }
    }
    const chapter = chapters[slug];
    const steps = guide.slice(12, 26);
    const variants = chapter.lessons[13];
    for (const [to, variant] of variants.entries()) {
      const page = steps[branchStep(slug, steps, 0, variants, 0, to, 2)];
      expect(page.sort).toBe(variant.frames.at(-1)!.id);
      expect(readerStep(slug, page, guide).refs[0].url).toBe(clips[to % 2 ? "ex6-108" : "ex6-28"].ref);
    }
    const pairs = stages(chapter, guide.slice(1, 3), chapter.lessons[2][1].frames, "th");
    expect(pairs.every((f) => f.title.includes("4 ลูก"))).toBe(true);
  });
});

describe("Extreme replay coverage", () => {
  for (const [slug, starts] of Object.entries(planned)) {
    const chapter = chapters[slug];
    it(slug + " has a reachable, playable example for every planned sequence", () => {
      const blocks = inPhases(rows(slug)).flatMap((phase) => phase.blocks.map((b) => b.steps));
      const supported = blocks.filter((steps) => hasExtremePlan(slug, steps[0]));
      expect(supported.map((steps) => steps[0].sort)).toEqual([...starts].sort((a, b) => a - b));
      for (const steps of supported) {
        const variants = chapter.lessons[steps[0].sort];
        for (const branch of variants) {
          const route = stages(chapter, steps, branch.frames, "en");
          expect(route.length).toBeGreaterThanOrEqual(2);
          expect(new Set(route.map((f) => JSON.stringify(f.spots))).size).toBeGreaterThan(1);
          for (const [i, f] of route.entries()) {
            expect(existsSync("public/guides/movement/" + slug + "/" + f.id + ".webp")).toBe(true);
            expect(f.title.trim()).not.toBe("");
            if (f.focus) expect(f.spots[f.focus]).toBeDefined();
            for (const seat of SEATS) {
              const key = focused(f, seat);
              if (!key) continue;
              const path = pathFor(route[i - 1]?.spots ?? {}, f, key, key);
              expect(along(path, 1, f.aspect)).toEqual(f.spots[key]);
              expect(path.flat().every((n) => Number.isFinite(n) && n >= 0 && n <= 100)).toBe(true);
            }
          }
        }
      }
    });
  }
  it("keeps the two Absolute Authority strategies separate", () => {
    const steps = rows("ex3-queen-eternal").slice(30, 38);
    const normal = stepsUnder(steps, steps[3].plan);
    const middle = stepsUnder(steps, steps[6].plan);
    expect(chooseBranch(chapters["ex3-queen-eternal"], normal, normal[0])).toBe(0);
    expect(chooseBranch(chapters["ex3-queen-eternal"], middle, middle[0])).toBe(2);
  });
  it("rotates Necron attacks without changing their order and stacks only on the last one", () => {
    const variants = chapters["ex5-necron"].lessons[28];
    for (const order of [
      [0, 1, 2, 3],
      [2, 1, 3, 0],
      [3, 0, 1, 2],
    ]) {
      for (const start of [0, 1, 2, 3]) {
        for (const pairs of [false, true]) {
          const track = rotateAttacks(variants, order, start, pairs);
          expect(track.map((f) => f.id)).toEqual(
            [0, 1, 2, 3].map((i) => [36, 35, 34, 37][order[(start + i) % 4]] + (pairs && i === 3 ? 4 : 0)),
          );
          expect(track.filter((f) => f.title?.includes(" + "))).toHaveLength(1);
        }
      }
    }
  });
  it("routes via a bridge and stops at both endpoints", () => {
    expect(
      along(
        [
          [10, 10],
          [10, 50],
          [50, 50],
        ],
        0.5,
        1,
      ),
    ).toEqual([10, 50]);
    expect(
      along(
        [
          [10, 10],
          [10, 50],
          [50, 50],
        ],
        0.5,
        0.5,
      ),
    ).toEqual([20, 50]);
    expect(
      along(
        [
          [40, 40],
          [40, 40],
        ],
        0.6,
        1,
      ),
    ).toEqual([40, 40]);
  });
  it("links every new clip and poster to a credited guide reference at the right video", () => {
    const byUrl = new Map<string | undefined, Ref>();
    for (const slug of Object.keys(planned)) {
      for (const row of rows(slug)) {
        const s = withExtraCue(slug, row);
        for (const r of s.refs) if (r.url) byUrl.set(r.url, r);
      }
    }
    for (const [key, cue] of Object.entries(clips)) {
      expect(cue.by).toBeTruthy();
      expect(byUrl.get(cue.ref)?.by).toBe(cue.by);
      expect(cue.url.split("?")[0]).toBe(cue.ref.split("?")[0]);
      expect(cue.url).toMatch(/\?t=\d+$/);
      expect(existsSync("public/guides/tells/" + key + ".webp")).toBe(true);
      expect(existsSync("public/guides/tells/" + key + ".gif")).toBe(true);
    }
  });
});
