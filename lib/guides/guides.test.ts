import { describe, expect, it } from "vitest";
import {
  cleanRefs, cleanRing, cleanSpots, fitPicture, inPhases, isCreditUrl, isPicturePath, isSlug, newPicturePath, plansOf,
  seatAssignments, slugify, stepsUnder, togglePoint, videosOf, withSeat, type StepRow,
} from "./index";

describe("reading position and partner lists", () => {
  const pairs = "MT·D3 / H2·D4 / ST·D2 / H1·D1";
  const spread = "MT เหนือ / ST ใต้ / H1 ตะวันตก / H2 ตะวันออก / D3 ตะวันตกเฉียงเหนือ / D4 ตะวันออกเฉียงเหนือ / D1 south-west / D2 south-east";
  it("keeps every assignment in the written order, including the heading", () => {
    expect(seatAssignments("คู่ตามภาพ: " + pairs)).toEqual({ label: "คู่ตามภาพ: ", items: pairs.split(" / "), pairs: true });
    expect(seatAssignments(spread)).toEqual({ label: "", items: spread.split(" / "), pairs: false });
  });
  it("leaves conditional, partial and ambiguous lines alone", () => {
    expect(seatAssignments(pairs.replace("ST", "MT"))).toBeNull();
    expect(seatAssignments(pairs + " when red")).toBeNull();
    expect(seatAssignments("MT / ST / H1 / H2")).toBeNull();
    expect(seatAssignments(spread.replace("D2 south-east", "D2 → MT"))).toBeNull();
  });
});

describe("two ways to play a mechanic (v350)", () => {
  const s = (id: number, plan: string | null = null, plan_en: string | null = null): StepRow => ({
    id, guide_id: 1, sort: id, phase: null, mech: "Absolute Authority", name: `s${id}`, note: null, picture: null,
    pic_w: null, pic_h: null, ring: 9, spots: {}, refs: [],
    phase_en: null, mech_en: null, name_en: null, note_en: null, plan, plan_en,
  });
  const ids = (list: StepRow[]) => list.map((x) => x.id);
  const box = [s(1), s(2, "game8", "game8"), s(3, "game8"), s(4, "รวมกัน", "Together"), s(5)];
  it("finds the ways in the order they first appear, game8's first", () => {
    expect(plansOf(box)).toEqual([{ plan: "game8", plan_en: "game8" }, { plan: "รวมกัน", plan_en: "Together" }]);
  });
  it("is no tabs at all when there is one way or none", () => {
    expect(plansOf([s(1), s(2)])).toEqual([]);
    expect(plansOf([s(1, "game8"), s(2, "game8"), s(3)])).toEqual([]);
  });
  it("shows a way's own steps and the ones every way shares, in order", () => {
    expect(ids(stepsUnder(box, "game8"))).toEqual([1, 2, 3, 5]);
    expect(ids(stepsUnder(box, "รวมกัน"))).toEqual([1, 4, 5]);
  });
  it("falls back to the first way for a choice that is not there", () => {
    expect(ids(stepsUnder(box, null))).toEqual([1, 2, 3, 5]);
    expect(ids(stepsUnder(box, "gone"))).toEqual([1, 2, 3, 5]);
  });
  it("leaves a mechanic played one way whole", () => {
    expect(ids(stepsUnder([s(1), s(2, "x")], "y"))).toEqual([1, 2]);
  });
});

describe("whose picture (v350)", () => {
  const path = `${"0b9c1f2e-3a4b-4c5d-8e6f-7a8b9c0d1e2f"}/g-1764000000000-abcd.webp`;
  it("keeps a creator and an https link", () => {
    expect(cleanRefs([{ path, w: 1, h: 1, by: " Nukemaru ", url: "https://youtu.be/sP2Ljn2Y2NA?t=264" }]))
      .toEqual([{ path, w: 1, h: 1, by: "Nukemaru", url: "https://youtu.be/sP2Ljn2Y2NA?t=264" }]);
  });
  it("drops a link it would not put in an href, and keeps the picture", () => {
    for (const url of ["javascript:alert(1)", "http://youtu.be/a", "https://youtu.be/a b", "https://x/\"><script>", 5]) {
      expect(cleanRefs([{ path, w: 1, h: 1, url }])).toEqual([{ path, w: 1, h: 1 }]);
    }
    expect(isCreditUrl("https://www.youtube.com/watch?v=sP2Ljn2Y2NA&t=264s")).toBe(true);
    expect(isCreditUrl(`https://youtu.be/${"a".repeat(300)}`)).toBe(false);
  });
  it("lists each video once, the moment left off", () => {
    const step = (refs: StepRow["refs"]): StepRow => ({
      id: 1, guide_id: 1, sort: 1, phase: null, mech: null, name: "x", note: null, picture: null, pic_w: null, pic_h: null,
      ring: 9, spots: {}, refs, phase_en: null, mech_en: null, name_en: null, note_en: null, plan: null, plan_en: null,
    });
    expect(videosOf([
      step([{ path, w: 1, h: 1, by: "Nukemaru", url: "https://youtu.be/AAA?t=10" }, { path, w: 1, h: 1, by: "Nukemaru", url: "https://youtu.be/AAA?t=99" }]),
      step([{ path, w: 1, h: 1, by: "Hamukatsu", url: "https://www.youtube.com/watch?v=BBB&t=5s" }, { path, w: 1, h: 1, say: "no credit" }]),
    ])).toEqual([
      { by: "Nukemaru", url: "https://youtu.be/AAA" },
      { by: "Hamukatsu", url: "https://www.youtube.com/watch?v=BBB" },
    ]);
  });
});

const UID = "0b9c1f2e-3a4b-4c5d-8e6f-7a8b9c0d1e2f";

describe("picture paths", () => {
  it("accepts what the editor writes", () => {
    expect(isPicturePath(newPicturePath(UID, "webp"))).toBe(true);
    expect(isPicturePath(newPicturePath(UID, "jpg"))).toBe(true);
  });
  it("refuses anything else", () => {
    expect(isPicturePath("https://evil.example/a.webp")).toBe(false);
    expect(isPicturePath(`${UID}/../a.webp`)).toBe(false);
    expect(isPicturePath(`${UID}/cover-1764000000000-abcd.webp`)).toBe(false);
    expect(isPicturePath(null)).toBe(false);
  });
});

describe("cleanSpots", () => {
  it("keeps seats, points and lines", () => {
    expect(cleanSpots({ MT: { at: [[50, 20.04]], say: " หน้าบอส " } }))
      .toEqual({ MT: { at: [[50, 20]], say: "หน้าบอส" } });
  });
  it("drops unknown seats, bad points and clamps", () => {
    expect(cleanSpots({
      XX: { at: [[1, 1]] },
      ST: { at: [["1", 2], [1, 2, 3], [120, -5], [NaN, 1]] },
      H1: "north",
      H2: { at: [] },
    })).toEqual({ ST: { at: [[100, 0]] } });
  });
  it("keeps at most four points", () => {
    const at = [[1, 1], [2, 2], [3, 3], [4, 4], [5, 5]];
    expect(cleanSpots({ D1: { at } }).D1?.at).toHaveLength(4);
  });
  it("reads garbage as nothing", () => {
    expect(cleanSpots(null)).toEqual({});
    expect(cleanSpots([1, 2])).toEqual({});
    expect(cleanSpots("MT")).toEqual({});
  });
});

describe("cleanRing", () => {
  it("clamps and defaults", () => {
    expect(cleanRing(99)).toBe(30);
    expect(cleanRing(1)).toBe(3);
    expect(cleanRing("x")).toBe(9);
  });
});

describe("togglePoint", () => {
  it("adds a point, and a tap on it takes it away", () => {
    const one = togglePoint([], [40, 40], 3);
    expect(one).toEqual([[40, 40]]);
    expect(togglePoint(one, [41, 41], 3)).toEqual([]);
  });
  it("a fifth point replaces the oldest", () => {
    const four: [number, number][] = [[10, 10], [20, 20], [30, 30], [40, 40]];
    expect(togglePoint(four, [80, 80], 3)).toEqual([[20, 20], [30, 30], [40, 40], [80, 80]]);
  });
});

describe("withSeat", () => {
  it("sets a seat and removes an empty one", () => {
    const s = withSeat({}, "MT", { at: [[1, 1]], say: "x" });
    expect(s).toEqual({ MT: { at: [[1, 1]], say: "x" } });
    expect(withSeat(s, "MT", { at: [], say: " " })).toEqual({});
  });
});

describe("slugs", () => {
  it("makes an address from a short name", () => {
    expect(slugify("M9S")).toBe("m9s");
    expect(slugify("  FRU — Futures Rewritten! ")).toBe("fru-futures-rewritten");
    expect(isSlug(slugify("M12S Door Boss"))).toBe(true);
    expect(isSlug("Bad Slug")).toBe(false);
    expect(slugify("ไทยล้วน")).toBe("");
  });
});

describe("fitPicture", () => {
  it("shrinks big pictures and keeps small ones", () => {
    expect(fitPicture(2800, 1400)).toEqual({ w: 1400, h: 700 });
    expect(fitPicture(800, 600)).toEqual({ w: 800, h: 600 });
  });
});

describe("inPhases", () => {
  const step = (id: number, sort: number, phase: string | null, mech: string | null = null): StepRow => ({
    id, guide_id: 1, sort, phase, mech, name: `s${id}`, note: null, picture: null,
    pic_w: null, pic_h: null, ring: 9, spots: {}, refs: [],
    phase_en: null, mech_en: null, name_en: null, note_en: null, plan: null, plan_en: null,
  });
  const shape = (steps: StepRow[]) => inPhases(steps)
    .map((g) => [g.phase, g.blocks.map((b) => [b.mech, b.steps.map((s) => s.id)])]);
  it("groups steps under the phase before them, in order", () => {
    expect(shape([step(3, 3, null), step(1, 1, "P1"), step(2, 2, null), step(4, 4, "P2")]))
      .toEqual([["P1", [[null, [1]], [null, [2]], [null, [3]]]], ["P2", [[null, [4]]]]]);
  });
  it("puts consecutive parts of one big mechanic in one block", () => {
    expect(shape([
      step(1, 1, "P1", "Void"), step(2, 2, null, "Void"), step(3, 3, null, null),
      step(4, 4, null, "Void"), step(5, 5, "P2", "Void"),
    ])).toEqual([
      ["P1", [["Void", [1, 2]], [null, [3]], ["Void", [4]]]],
      ["P2", [["Void", [5]]]],
    ]);
  });
});

describe("cleanRefs", () => {
  const path = newPicturePath(UID, "webp");
  it("keeps our own pictures with a size", () => {
    expect(cleanRefs([{ path, w: 800.4, h: 450, say: " บอสยกมือ " }]))
      .toEqual([{ path, w: 800, h: 450, say: "บอสยกมือ" }]);
  });
  it("drops anything else, and keeps four", () => {
    expect(cleanRefs([{ path: "https://x/a.png", w: 1, h: 1 }, { path }, "x", null])).toEqual([]);
    expect(cleanRefs(Array(6).fill({ path, w: 1, h: 1 }))).toHaveLength(4);
    expect(cleanRefs("nope")).toEqual([]);
  });
});

describe("a twenty-four read by party (2026-12-15)", () => {
  it("gives the parties only to a chaotic alliance raid", async () => {
    const { partiesFor } = await import("./index");
    expect(partiesFor("cha:The Cloud of Darkness (Chaotic)")).toEqual(["A", "B", "C"]);
    expect(partiesFor("ex:Enuo")).toBeNull();
    expect(partiesFor("cri:Another Aloalo Island (Savage)")).toBeNull();
    expect(partiesFor(null)).toBeNull();
  });

  it("stands a seat with three points at its own party's, and keeps one point for everybody", async () => {
    const { spotsForParty } = await import("./index");
    const spots = { MT: { at: [[10, 10], [50, 50], [90, 90]] as [number, number][] }, H1: { at: [[30, 30]] as [number, number][] } };
    expect(spotsForParty(spots, "B")).toEqual({ MT: { at: [[50, 50]] }, H1: { at: [[30, 30]] } });
    expect(spotsForParty(spots, "C").MT?.at).toEqual([[90, 90]]);
  });

  it("keeps a party's own lines without the letter, and everybody's lines", async () => {
    const { spotsForParty } = await import("./index");
    const spots = { D1: { say: "ทุกคน stack\nA: ไปเหนือ\nB: ไปตะวันตก\nC: ไปตะวันออก", say_en: "A: north\nB: west\nC: east" } };
    expect(spotsForParty(spots, "B")).toEqual({ D1: { say: "ทุกคน stack\nไปตะวันตก", say_en: "west" } });
  });
});
