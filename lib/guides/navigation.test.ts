import { describe, expect, it } from "vitest";
import type { StepRow } from "./index";
import { anchorOf, findMechanics, guideNav, idFromHash, partHref, partOf, phaseLabel, placeOf } from "./navigation";
import { bossesOf } from "./bosses";

let id = 0;
const s = (phase: string | null, mech: string | null, extra: Partial<StepRow> = {}): StepRow => ({
  id: ++id, guide_id: 1, sort: id, phase, mech, name: `step ${id}`, note: null, picture: null,
  pic_w: null, pic_h: null, ring: 9, spots: {}, refs: [],
  phase_en: null, mech_en: null, name_en: null, note_en: null, plan: null, plan_en: null, ...extra,
});

describe("the way through a fight (2026-12-14)", () => {
  const ucob = [
    s("เตรียมตัว", "Waymarks", { mech_en: "Waymarks" }),
    s("P1 Twintania", "Twister", { mech_en: "Twister" }),
    s(null, "Twister", { mech_en: "Twister" }),
    s(null, "Fireball", { mech_en: "Fireball" }),
    s("P2 Nael deus Darnus", "Twister", { mech_en: "Twister" }),
    s(null, "ท่าที่มาตลอดไฟต์"),
    s("P4 Eyes", "Eyes"),
    s("P4 Saving Haurchefant", "Eyes"),
  ];
  const nav = guideNav(ucob);

  it("finds mechanics across phases without renumbering the results", () => {
    const find = (q: string) => findMechanics(nav, q).map(g => [g.part, g.mechs.map(m => m.id)]);
    expect(find("   ")).toHaveLength(nav.length);
    expect(find("twister")).toEqual([[1, ["twister"]], [2, ["twister-2"]]]);
    expect(find("TwIsTER P2")).toEqual([[2, ["twister-2"]]]);
    expect(find("saving haurchefant")).toEqual([[4, ["eyes-2"]]]);
    expect(find("ท่าที่มา")).toEqual([[2, ["mech-5"]]]);
    expect(find("#3")).toEqual([[1, ["fireball"]]]);
    expect(find("99")).toEqual([]);
  });

  it("names the phases by their P number, the preparation #prep", () => {
    expect(nav.map((p) => p.id)).toEqual(["prep", "p1", "p2", "p4", "p4-2"]);
    expect(nav.map((p) => p.tag)).toEqual([null, "P1", "P2", "P4", "P4"]);
    expect(nav[2].name).toBe("Nael deus Darnus");
    expect(nav[0].name).toBe("เตรียมตัว");
  });

  it("numbers the mechanics as the page does, a box of steps once", () => {
    expect(nav.flatMap((p) => p.mechs.map((m) => m.n))).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(nav[1].mechs.map((m) => m.name)).toEqual(["Twister", "Fireball"]);
  });

  it("gives a mechanic its English name as an address, -2 on a repeat", () => {
    expect(nav[1].mechs[0].id).toBe("twister");
    expect(nav[2].mechs[0].id).toBe("twister-2");
    expect(nav[1].mechs[1].id).toBe("fireball");
  });

  it("falls back to the Thai name, then to its number", () => {
    expect(nav[2].mechs[1].id).toBe("mech-5");
    expect(nav[3].mechs[0].id).toBe("eyes");
    expect(nav[4].mechs[0].id).toBe("eyes-2");
  });

  it("never takes an id the page already has", () => {
    const n2 = guideNav([s("ช่วงแรก", "Rewards", { mech_en: "Rewards" }), s(null, "Talk", { mech_en: "talk" })]);
    expect(n2[0].id).toBe("phase-1");
    expect(n2[0].mechs.map((m) => m.id)).toEqual(["rewards-2", "talk-2"]);
    const n4 = guideNav([s(null, "Unlock Body", { mech_en: "Unlock Body" }), s(null, "Guide steps end", { mech_en: "Guide steps end" })]);
    expect(n4[0].mechs.map((m) => m.id)).toEqual(["unlock-body-2", "guide-steps-end-2"]);
  });

  it("labels a phase by its tag, or its name in the reader's language", () => {
    const n3 = guideNav([s("สนามแยก ครั้งที่ 1", "A", { phase_en: "Split arena 1" })]);
    expect(phaseLabel(nav[1], "th")).toBe("P1");
    expect(phaseLabel(n3[0], "en")).toBe("Split arena 1");
    expect(phaseLabel(n3[0], "th")).toBe("สนามแยก ครั้งที่ 1");
  });

  it("knows where a reader is from an id", () => {
    expect(placeOf(nav, "fireball")).toEqual({ phase: 1, mech: 1 });
    expect(placeOf(nav, "p2")).toEqual({ phase: 2, mech: -1 });
    expect(placeOf(nav, null)).toBeNull();
    expect(placeOf(nav, "nowhere")).toBeNull();
  });

  it("takes only this guide's own ids from the URL", () => {
    expect(idFromHash(nav, "#p4-2")).toBe("p4-2");
    expect(idFromHash(nav, "#twister-2")).toBe("twister-2");
    expect(idFromHash(nav, "#rewards")).toBeNull();
    expect(idFromHash(nav, "#%E0%A4%A")).toBeNull();
    expect(idFromHash(nav, "#")).toBeNull();
    expect(idFromHash(nav, `#${"x".repeat(80)}`)).toBeNull();
  });

  it("gives every phase a page of its own, the overview the guide's address", () => {
    expect(partHref("ucob", nav, -1)).toBe("/guides/ucob");
    expect(partHref("ucob", nav, 3)).toBe("/guides/ucob?p=p4");
    expect(partHref("ucob", nav, 9)).toBe("/guides/ucob");
    expect(partOf(nav, "p4-2")).toBe(4);
    expect(partOf(nav, null)).toBe(-1);
    expect(partOf(nav, "twister")).toBe(-1);
    expect(partOf(nav, "rewards")).toBe(-1);
  });

  it("makes addresses of Latin letters and digits only", () => {
    expect(anchorOf("Akh Morn / Exaflare")).toBe("akh-morn-exaflare");
    expect(anchorOf("Pätch 7.0")).toBe("patch-7-0");
    expect(anchorOf("ท่าที่มาตลอดไฟต์")).toBe("");
  });
});

describe("who each phase is fought against (2026-12-14)", () => {
  const p = (tag: string | null, name_en: string, id = "x") => ({ id, tag, name: name_en, name_en });
  it("reads a phase by its tag and name, then its tag alone", () => {
    expect(bossesOf("ucob", p("P4", "Twintania and Nael")).map((b) => b.id)).toEqual(["twintania", "nael"]);
    expect(bossesOf("ucob", p("P1", "Renamed by an admin")).map((b) => b.id)).toEqual(["twintania"]);
  });
  it("shows nobody before the pull, on a guide without bosses, or with no phase", () => {
    expect(bossesOf("ucob", p(null, "Setup", "prep"))).toEqual([]);
    expect(bossesOf("no-such-guide", p("P1", "Twintania"))).toEqual([]);
    expect(bossesOf("ucob", null)).toEqual([]);
  });
});
