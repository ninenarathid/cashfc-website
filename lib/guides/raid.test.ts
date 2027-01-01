import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { inPhases, spotsForParty, type StepRow } from "./index";
import { branchStep, chooseBranch, hasRaidPlan, stages, type Chapter } from "./extreme";
import { raidStep, twoOrbs } from "./raidCues";
import books from "./raidPlans.json";
import clips from "./raidTells.json";

const chapters = books as unknown as Record<string, Chapter>;
const slugs = [
  ...Array.from({ length: 11 }, (_, i) => "m" + (i + 1) + "s"), "m12s-1", "m12s-2",
  "ucob", "uwu", "tea", "dsr", "top", "fru", "dmu", "cod-chaotic",
  "merchants-tale", "sildihn-savage", "rokkon-savage", "aloalo-savage",
];

function guide(slug: string): StepRow[] {
  const { steps } = JSON.parse(readFileSync("scripts/guides/data/" + slug + ".json", "utf8"));
  return steps.map((s: StepRow, i: number) => ({ ...s, sort: i + 1, refs: s.refs ?? [], spots: {} }));
}

describe("Raid replays", () => {
  it.each(slugs)("keeps %s routes on the right pages with matching artwork", slug => {
    const chapter = chapters[slug];
    const blocks = inPhases(guide(slug)).flatMap(p => p.blocks);
    expect(Object.keys(chapter.lessons).length).toBeGreaterThan(0);
    for (const [n, variants] of Object.entries(chapter.lessons)) {
      const steps = blocks.find(b => b.steps[0].sort === +n)!.steps;
      expect(hasRaidPlan(slug, steps[0], steps[0])).toBe(true);
      for (const [i, route] of variants.entries()) {
        expect(route.frames.length).toBeGreaterThan(1);
        const frames = stages(chapter, steps, route.frames, "th");
        for (const f of frames) {
          const step = steps.find(s => s.sort === f.n)!;
          expect(hasRaidPlan(slug, steps[0], step)).toBe(true);
          expect(f.title).toBeTruthy();
          expect(f.title).not.toMatch(/^-\d+\s/);
          expect(existsSync("public/guides/movement/" + slug + "/" + f.n + ".webp")).toBe(true);
          for (const position of Object.values(f.spots)) {
            expect(position).toHaveLength(2);
            expect(position.every(v => Number.isFinite(v) && v >= 0 && v <= 100)).toBe(true);
          }
        }
        for (const [j, next] of variants.entries()) {
          if (i === j) continue;
          const index = branchStep(slug, steps, 0, variants, i, j);
          expect(next.frames.map(f => f.id)).toContain(steps[index].sort);
          expect(chooseBranch(chapter, steps, steps[index])).toBe(j);
        }
      }
    }
  });

  it("lists Smokeater examples in cast order", () => {
    const routes = chapters["rokkon-savage"].lessons[9];
    expect(routes.map(route => route.frames[0].id)).toEqual([11, 14, 17, 20]);
  });

  it("moves the selected CoD party on the right path", () => {
    const steps = guide("cod-chaotic").slice(31, 37);
    const chapter = chapters["cod-chaotic"];
    for (const [i, party] of (["A", "B", "C"] as const).entries()) {
      const row = steps[0];
      const at: [number, number][] = [[4, 61], [21, 81], [90, 14]];
      row.spots = spotsForParty({ MT: { at } }, party);
      expect(stages(chapter, steps, chapter.lessons[32][0].frames, "en")[0].spots.MT).toEqual(at[i]);
    }
  });

  it("changes the cue with both Void Stardust markers and both orb counts", () => {
    const rows = guide("m11s");
    for (const n of [13, 14, 18, 19]) {
      const refs = raidStep("m11s", rows[n - 1], rows).refs;
      const spread = n === 13 || n === 19;
      expect(refs.map(r => r.url)).toEqual([
        clips[spread ? "m11s-7" : "m11s-stack"].ref,
        ...(n < 15 ? [clips["m11s-bait"].ref] : []),
      ]);
    }
    const m10 = guide("m10s");
    expect(raidStep("m10s", m10[16], m10).refs[0].url).toBe(clips["m10s-8"].ref);
    expect(raidStep("m10s", m10[17], m10).refs.map(r => r.url)).toEqual([twoOrbs.url, clips["m10s-7"].ref]);
    expect(existsSync("public" + twoOrbs.path)).toBe(true);
  });

  it("links credited GIFs and still frames from every guide", () => {
    const used = new Map<string, string>();
    for (const slug of slugs) {
      const rows = guide(slug);
      expect(Object.keys(clips).some(name => name.startsWith(slug + "-"))).toBe(true);
      for (const row of rows) {
        const { refs } = raidStep(slug, row, rows);
        for (const r of refs) if (r.url && r.by) used.set(r.url, r.by);
      }
    }
    const seen = new Set<string>();
    for (const [key, cue] of Object.entries(clips)) {
      expect(used.get(cue.ref), key).toBe(cue.by);
      expect(seen.has(cue.ref)).toBe(false);
      seen.add(cue.ref);
      expect(cue.url.split("?")[0]).toBe(cue.ref.split("?")[0]);
      expect(cue.url).toMatch(/\?t=\d+$/);
      for (const ext of [".gif", ".webp"]) expect(existsSync("public/guides/tells/" + key + ext)).toBe(true);
    }
  });
});
