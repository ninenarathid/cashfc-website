import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { inPhases, SEATS, type Point, type Seat, type Spots, type StepRow } from "./index";
import { guideNav } from "./navigation";
import { exampleFor, movement, planForStep, type Example } from "./movement";
import { frameAt, timeline } from "./movementFrame";

interface SourceStep {
  phase: string; mech: string; name: string; en?: { phase: string; mech: string; name: string };
  strict: boolean | Seat[]; scene?: { roles?: Partial<Record<Seat, Point>> };
}

// Exercise the published guide structure and the same anchors the reader uses.
// Only positions marked strict are saved as spots for the reader.
function examples(slug: string) {
  const source: SourceStep[] = JSON.parse(readFileSync(`scripts/guides/data/${slug}.json`, "utf8")).steps;
  const rows: StepRow[] = source.map((s, i) => {
    const spots: Spots = {};
    for (const seat of SEATS) {
      const p = s.scene?.roles?.[seat];
      if (p && (s.strict === true || (s.strict && s.strict.includes(seat)))) spots[seat] = { at: [p] };
    }
    return {
      id: i, guide_id: 1, sort: i, phase: s.phase, mech: s.mech, name: s.name, note: null, spots,
      phase_en: s.en?.phase ?? null, mech_en: s.en?.mech ?? null, name_en: s.en?.name ?? null,
      note_en: null, plan: null, plan_en: null, picture: null, pic_w: null, pic_h: null, ring: 9, refs: [],
    };
  });
  const nav = guideNav(rows);
  const result = new Map<Example, StepRow[]>();
  inPhases(rows).forEach((phase, i) => phase.blocks.forEach(({ steps }, j) => {
    const key = exampleFor(slug, nav[i].mechs[j].id, steps);
    if (key) result.set(key, steps);
  }));
  return result;
}

const fru = examples("fru");
const m11s = examples("m11s");
const cyclonic = fru.get("cyclonic-break")!;

describe("guide movement previews", () => {
  it("only exposes the reviewed mechanics with complete positions in the correct order", () => {
    expect([...fru.keys()]).toEqual(["cyclonic-break"]);
    expect([...m11s.keys()]).toEqual([
      "raw-steel-trophy-raw-steel", "trophy-weapons-assault-evolved", "dance-of-domination-trophy",
    ]);
    expect(exampleFor("m11s", "cyclonic-break", cyclonic)).toBeNull();
    expect(exampleFor("fru", "cyclonic-break", cyclonic.slice(1))).toBeNull();
    const changed = [...cyclonic];
    [changed[2], changed[3]] = [changed[3], changed[2]];
    expect(exampleFor("fru", "cyclonic-break", changed)).toBeNull();
    expect(exampleFor("fru", "cyclonic-break", [{ ...cyclonic[0], spots: {} }, ...cyclonic.slice(1)])).toBeNull();
  });

  it("plays one dragon color per pass, with the seat's own direction and partner", () => {
    const blue = movement("cyclonic-break", cyclonic, false, "MT", "en");
    const red = movement("cyclonic-break", cyclonic, true, "MT", "en");
    expect(blue.beats.map(b => b.effect)).toEqual(["ready", "cleave", "spread", "return", "swap"]);
    expect(red.beats.map(b => b.effect)).toEqual(["ready", "cleave", "pairs", "return", "swap"]);
    expect(blue.beats[2].roles.MT).toEqual(cyclonic[2].spots.MT?.at?.[0]);
    expect(red.beats[2].roles.MT).toEqual(cyclonic[3].spots.MT?.at?.[0]);
    expect(red.beats[2].tip).toContain("counterclockwise and stack with D3");
    expect(movement("cyclonic-break", cyclonic, true, "D3", "th").beats[2].tip).toContain("ตามเข็ม ไปรับ stack กับ MT");
  });

  it("keeps the two Raw Steel patterns separate and the last full stack clear of the axe", () => {
    const raw = "raw-steel-trophy-raw-steel";
    expect(movement(raw, m11s.get(raw)!, true, "H1", "en").beats.at(-1)?.effect).toBe("scythe");
    expect(movement(raw, m11s.get(raw)!, false, "H1", "en").beats.at(-1)?.effect).toBe("axe");
    const key = "trophy-weapons-assault-evolved";
    const { beats } = movement(key, m11s.get(key)!, false, "D2", "th");
    const { boss, paths } = timeline(beats, false).at(-1)!;
    for (const { to } of Object.values(paths)) {
      expect(Math.hypot(to[0] - boss.to[0], to[1] - boss.to[1])).toBeGreaterThan(18 * 520 / 68.4 + 31);
    }
  });

  it("repeats only the relevant movement in each reader diagram", () => {
    function effects(key: Example, index: number, red = false) {
      const { first, last, alternate } = planForStep(key, index, red);
      const steps = (fru.get(key) ?? m11s.get(key))!;
      return movement(key, steps, alternate, "MT", "th").beats.slice(first, last + 1).map(b => b.effect);
    }
    expect(effects("cyclonic-break", 0)).toEqual(["ready", "cleave", "spread", "return", "swap"]);
    expect(effects("cyclonic-break", 2, true)).toEqual(["spread"]);
    expect(effects("cyclonic-break", 3)).toEqual(["pairs"]);
    expect(planForStep("cyclonic-break", 4, true).alternate).toBe(true);
    expect(effects("cyclonic-break", 5)).toEqual(["swap"]);
    expect(effects("raw-steel-trophy-raw-steel", 1)).toEqual(["ready", "ready", "scythe"]);
    expect(effects("trophy-weapons-assault-evolved", 0)).toEqual(["weapons", "face", "donut", "cross", "center"]);
    expect(effects("trophy-weapons-assault-evolved", 4)).toEqual(["cross"]);
    expect(effects("dance-of-domination-trophy", 0)).toEqual(["ready", "lines"]);
    expect(effects("dance-of-domination-trophy", 1)).toEqual(["safe"]);
  });

  it("keeps all eight paths continuous when seeking and holds the final positions", () => {
    for (const [key, steps] of [...fru, ...m11s]) {
      for (const alt of [false, true]) {
        const { beats, duration, round } = movement(key, steps, alt, "H2", "en");
        const track = timeline(beats, round);
        expect(frameAt(track, 0).index).toBe(0);
        expect(frameAt(track, duration).travel).toBe(1);
        for (const [i, step] of track.entries()) {
          expect(frameAt(track, step.start).index).toBe(i);
          expect(frameAt(track, step.start + .8 * step.beat.seconds).travel).toBe(1);
          for (const seat of SEATS) {
            const path = step.paths[seat];
            expect(path.at(0)).toEqual(track[Math.max(0, i-1)].paths[seat].to);
            expect(path.at(1)).toEqual(path.to);
            for (const coordinate of path.to) expect(coordinate >= 40 && coordinate <= 560).toBe(true);
          }
        }
      }
    }
  });
});
