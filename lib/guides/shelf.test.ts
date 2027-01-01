import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cardText, expansionsOf, matchesGuide, newestFirst, recentGuideIds, rememberGuide,
  savageTiers, type ShelfGuide,
} from "./shelf";

const guide: ShelfGuide = {
  id: 9, slug: "m9s", name: "Vamp Fatale · AAC Heavyweight M1 (Savage)", short: "M9S",
  expansion: "Dawntrail", category: "savage", patch: "7.4", content_key: "sav:M9S", published: true, sort: 9,
};

describe("guide shelf", () => {
  it("keeps the floor order inside a patch and keeps Criterion Savage in Criterion", () => {
    const tiers = savageTiers([
      { ...guide, patch: "7.05", short: "M1S", name: "Black Cat · AAC Light-heavyweight M1 (Savage)" },
      { ...guide, short: "M12S-2", sort: 13 },
      { ...guide, patch: "7.2", short: "M5S" },
      { ...guide, content_key: "cri:Another Aloalo Island (Savage)", patch: "6.51" },
      guide,
      { ...guide, short: "M12S-1", sort: 12 },
    ]);
    expect(tiers.map(t => t.patch)).toEqual(["7.4", "7.2", "7.05"]);
    expect(tiers[0].name).toBe("AAC Heavyweight");
    expect(tiers[0].guides.map(g => g.short)).toEqual(["M9S", "M12S-1", "M12S-2"]);
    expect(tiers[2].name).toBe("AAC Light-heavyweight");
  });

  it("shows newer fights first even when two Extremes share a patch", () => {
    const ex = { ...guide, category: "extreme" as const, patch: "7.0" };
    const rows = [{ ...ex, sort: 1 }, { ...ex, sort: 3, patch: "7.1" }, { ...ex, sort: 2 }];
    expect(rows.sort(newestFirst).map(g => g.sort)).toEqual([3, 2, 1]);
  });

  it("searches codes, patch, boss and duty together, including apostrophes and split fights", () => {
    expect(matchesGuide(guide, " M9s vamp PATCH 7.4 ")).toBe(true);
    expect(matchesGuide(guide, "AAC Heavyweight")).toBe(true);
    expect(matchesGuide(guide, "m9s 7.2")).toBe(false);
    expect(matchesGuide({ ...guide, short: "M12S-2" }, "m12s2")).toBe(true);
    expect(matchesGuide({ ...guide, name: "Dragonsong's Reprise (Ultimate)" }, "dragonsongs")).toBe(true);
  });

  it("retains guides without a short code or a known expansion", () => {
    const custom = { ...guide, name: "ไกด์ใหม่", short: null, expansion: "Custom", patch: null };
    expect(expansionsOf([custom, guide, guide])).toEqual(["Dawntrail", "Custom"]);
    expect(cardText(custom)).toEqual({ title: "ไกด์ใหม่", detail: "Custom", badge: null });
    expect(cardText(guide)).toEqual({ title: "Vamp Fatale", detail: "AAC Heavyweight M1", badge: "M9S" });
  });
});

describe("reading history", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("recovers from malformed storage, moves revisited guides to the front and bounds the list", () => {
    let saved = "broken";
    vi.stubGlobal("localStorage", {
      getItem: () => saved,
      setItem: (_key: string, value: string) => { saved = value; },
    });
    expect(recentGuideIds()).toEqual([]);
    for (let i = 1; i <= 14; i++) rememberGuide(i);
    rememberGuide(10);
    expect(recentGuideIds()).toEqual([10, 14, 13, 12, 11, 9, 8, 7, 6, 5, 4, 3]);
  });
});
