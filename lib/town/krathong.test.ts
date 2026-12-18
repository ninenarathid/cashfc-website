import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { ITEMS, type ItemId } from "./items";
import { COLORS, COLOR_SLOTS, KT_CODE, PARTS, PART, START, awardsOf, bestPay, catalogJson, check, cleanName, colorOf, costOf, designCode, designFromCode, familiesOf, partsOf, shortOf, shuffledFor, type AwardView, type Design, type Pick } from "./krathong";
import { hallPedestals } from "@/components/town/festival-map";
import { LOY_KRATHONG_2026 as LK, calendarOrder, hallUp, isOpen, nextWindow, stageOf, untilText, whenText, windowOf } from "./festivals";

describe("the krathong's parts", () => {
  it("pays only with things the town has", () => {
    for (const part of PARTS) for (const [id, n] of part.pay) {
      expect(ITEMS[id as ItemId], `${part.id} pays with ${id}`).toBeTruthy();
      expect(n).toBeGreaterThan(0);
    }
  });
  it("has six bases, six rings, four lights, fourteen centrepieces and fourteen trims, every line among them", () => {
    expect([partsOf("base").length, partsOf("ring").length, partsOf("light").length, partsOf("centre").length, partsOf("trim").length]).toEqual([6, 6, 4, 14, 14]);
    expect(new Set(partsOf("centre").map((x) => x.family)).size).toBe(10);
    expect(new Set(partsOf("trim").map((x) => x.family)).size).toBe(10);
  });
  it("can be paid, every part, with something the town's shop sells (a newcomer's few coins)", () => {
    const SHOP = new Set(["bananaLeaf", "flour", "dough", "oil", "sugar", "egg", "seaweed", "shrimpLive", "cricket", "salt", "stickyRice", "worm", "lure", "floatBell"]);
    for (const part of PARTS) expect(part.pay.some(([id]) => SHOP.has(id)), part.id).toBe(true);
  });
  it("keeps ids unique", () => expect(new Set(PARTS.map((x) => x.id)).size).toBe(PARTS.length));
});

describe("a design", () => {
  const d: Design = { base: ["b_wood", 1], ring: ["r_marigold", 0], light: ["l_candle", 0], centre: ["c_flower", 0], trims: [["t_flower", 0], ["t_shell", 0]] };
  it("is checked part by part", () => {
    expect(check(START)).toBeNull();
    expect(check(d)).toBeNull();
    expect(check({ ...d, base: ["c_flower", 0] })).toBe("slot");
    expect(check({ ...d, base: ["nope", 0] })).toBe("part");
    expect(check({ ...d, ring: ["r_marigold", PART.r_marigold.pay.length] })).toBe("pay");
    expect(check({ ...d, ring: ["r_marigold", -1] })).toBe("pay");
    expect(check({ ...d, trims: [["t_flower", 0], ["t_flower", 0], ["t_flower", 0], ["t_flower", 0]] })).toBe("trims");
    expect(check({ ...d, trims: [["c_flower", 0]] })).toBe("slot");
  });
  it("sums what it takes", () => {
    expect(Object.fromEntries(costOf(d))).toEqual({ carvingBlank: 1, marigold: 8, beeswax: 1, snail: 1 });
    expect(shortOf(d, (id) => (id === "marigold" ? 5 : 9))).toEqual([{ id: "marigold", need: 8, have: 5 }]);
  });
  it("takes a colour on any part, free, and refuses one past the slots", () => {
    const dyed: Design = { ...d, base: ["b_wood", 1, 3], ring: ["r_marigold", 0, 8], trims: [["t_flower", 0, 10]] };
    expect(check(dyed)).toBeNull();
    expect(Object.fromEntries(costOf(dyed))).toEqual({ carvingBlank: 1, marigold: 8, beeswax: 1 });
    expect([colorOf(dyed.base), colorOf(dyed.light), colorOf(dyed.trims[0])]).toEqual([3, 0, 10]);
    expect(check({ ...d, base: ["b_wood", 1, COLOR_SLOTS] })).toBe("color");
    expect(check({ ...d, base: ["b_wood", 1, 1.5] as unknown as Pick })).toBe("color");
    expect(COLORS.length).toBeLessThanOrEqual(COLOR_SLOTS);
    expect(COLORS[0].mode).toBe("own");
  });
  it("picks a payment the bag can meet", () => {
    expect(bestPay("b_wood", (id) => (id === "carvingBlank" ? 2 : 0))).toBe(1);
    expect(bestPay("b_wood", () => 0)).toBe(0);
    expect(bestPay("t_flower", (id) => (id === "marigold" ? 3 : 0), new Map([["marigold" as ItemId, 2]]))).toBe(0);
  });
  it("names the lines it carries", () => expect(familiesOf(d).sort()).toEqual(["farm", "fishing", "insects", "wood"]));
  it("cleans a name", () => {
    expect(cleanName("  กระทง   ของฉัน \n")).toBe("กระทง ของฉัน");
    expect(cleanName("   ")).toBeNull();
    expect([...(cleanName("x".repeat(40)) ?? "")].length).toBe(24);
  });
});

describe("the awards", () => {
  const e = (id: number, votes: number, made = id) => ({ id, votes, made });
  it("gives three places, equal popoto sharing one", () => {
    expect(awardsOf([e(1, 5), e(2, 5), e(3, 3), e(4, 2), e(5, 0)], null)).toEqual([
      { entry: 1, kind: "popular", place: 1 }, { entry: 2, kind: "popular", place: 1 }, { entry: 3, kind: "popular", place: 3 },
    ]);
    expect(awardsOf([e(1, 4), e(2, 3), e(3, 3), e(4, 3), e(5, 1)], 5).map((a) => [a.entry, a.place, a.kind])).toEqual([
      [1, 1, "popular"], [2, 2, "popular"], [3, 2, "popular"], [4, 2, "popular"], [5, 1, "judge"],
    ]);
  });
  it("gives nothing for no popoto, and ignores a judge's pick that is no entry", () => {
    expect(awardsOf([e(1, 0)], 9)).toEqual([]);
  });
  it("stands the hall's pedestals in place order, a tie taking turns on one, none left empty", () => {
    const aw = (entry: number, place: number, kind: "popular" | "judge" = "popular") => ({ entry, place, kind }) as unknown as AwardView;
    const ids = (awards: AwardView[]) => hallPedestals(awards).map((g) => g.map((a) => a.entry));
    // (2026: 1, 2, then three tied for third)
    expect(ids([aw(9, 3), aw(4, 3), aw(1, 1), aw(2, 2), aw(7, 3)])).toEqual([[1], [2], [4, 7, 9]]);
    expect(ids([aw(1, 1), aw(2, 1), aw(3, 3)])).toEqual([[1], [2], [3]]);
    expect(ids([1, 2, 3, 4, 5].map((n) => aw(n, 1)))).toEqual([[1, 2], [3], [4, 5]]);
    expect(ids([aw(1, 1), aw(2, 2), aw(3, 2), aw(5, 1, "judge")])).toEqual([[1], [2], [3]]);
    expect(ids([aw(1, 1)])).toEqual([[1]]);
    expect(ids([])).toEqual([]);
  });
});

describe("the order of the gallery", () => {
  const list = Array.from({ length: 30 }, (_, i) => ({ id: i + 1 }));
  it("is the same for one member and differs between members", () => {
    expect(shuffledFor(list, "a").map((x) => x.id)).toEqual(shuffledFor(list, "a").map((x) => x.id));
    expect(shuffledFor(list, "a").map((x) => x.id)).not.toEqual(shuffledFor(list, "b").map((x) => x.id));
    expect(shuffledFor(list, "a").map((x) => x.id).sort((x, y) => x - y)).toEqual(list.map((x) => x.id));
  });
});

describe("the calendar", () => {
  const t = (iso: string) => Date.parse(iso);
  it("follows Loy Krathong 2026's windows", () => {
    expect(stageOf(LK, t("2026-11-22T10:00:00Z"))).toBe("hidden");
    expect(stageOf(LK, t("2026-11-23T05:00:00Z"))).toBe("coming");
    expect(stageOf(LK, t("2026-11-23T11:00:00Z"))).toBe("on");
    expect(isOpen(windowOf(LK, "make"), t("2026-11-23T11:00:00Z"))).toBe(true);
    // (entries until midnight, 24 Nov 17:00 UTC; the float from 18:00 overlaps them; the vote after them)
    expect(isOpen(windowOf(LK, "make"), t("2026-11-24T11:00:00Z"))).toBe(true);
    expect(isOpen(windowOf(LK, "float"), t("2026-11-24T11:00:00Z"))).toBe(true);
    expect(isOpen(windowOf(LK, "make"), t("2026-11-24T17:00:00Z"))).toBe(false);
    // (the vote runs with the entries: the owner, 2026-11-24)
    expect(isOpen(windowOf(LK, "vote"), t("2026-11-23T11:00:00Z"))).toBe(true);
    expect(isOpen(windowOf(LK, "vote"), t("2026-11-24T16:59:00Z"))).toBe(true);
    expect(isOpen(windowOf(LK, "vote"), t("2026-11-24T17:00:00Z"))).toBe(false);
    expect(isOpen(windowOf(LK, "results"), t("2026-11-25T13:59:00Z"))).toBe(false);
    expect(isOpen(windowOf(LK, "results"), t("2026-11-25T14:00:00Z"))).toBe(true);
    expect(isOpen(windowOf(LK, "float"), t("2026-11-25T21:59:00Z"))).toBe(true);
    expect(isOpen(windowOf(LK, "results"), t("2027-01-01T00:00:00Z"))).toBe(true);
    expect(stageOf(LK, t("2026-11-25T22:00:00Z"))).toBe("after");
    // (the hall stands with the results, until a window of its own takes it down: the owner, 2026-12-18)
    expect(hallUp(LK, t("2026-11-25T13:59:00Z"))).toBe(false);
    expect(hallUp(LK, t("2027-01-01T00:00:00Z"))).toBe(true);
    const down = { ...LK, windows: [...LK.windows, { kind: "hall" as const, from: windowOf(LK, "results")!.from, until: "2026-12-18T10:00:00Z", th: "", en: "" }] };
    expect(hallUp(down, t("2026-12-18T09:59:00Z"))).toBe(true);
    expect(hallUp(down, t("2026-12-18T10:00:00Z"))).toBe(false);
    expect(isOpen(windowOf(down, "results"), t("2027-01-01T00:00:00Z"))).toBe(true);
    expect(nextWindow(LK, t("2026-11-23T05:00:00Z"))?.kind).toBe("make");
    expect(nextWindow(LK, t("2026-11-23T12:00:00Z"))?.kind).toBe("float");
  });
  it("speaks Bangkok time", () => {
    expect(whenText(windowOf(LK, "float")!.from, true)).toBe("อ. 24 พ.ย. 18:00");
    expect(whenText(windowOf(LK, "make")!.from, false)).toBe("Mon 23 Nov 18:00");
    expect(untilText("2026-11-24T11:00:00Z", t("2026-11-23T08:30:00Z"), true)).toBe("1 วัน 2 ชม.");
  });
  it("orders on, coming and past", () => {
    const later = { ...LK, id: 2, year: 2027, starts: "2027-11-01T00:00:00Z", ends: "2027-11-20T00:00:00Z", windows: LK.windows.map((w) => ({ ...w, from: w.from.replace("2026", "2027"), until: w.until?.replace("2026", "2027") ?? null })) };
    const o = calendarOrder([later, LK], t("2026-11-24T12:00:00Z"));
    expect([o.on.map((f) => f.id), o.coming.map((f) => f.id), o.past.map((f) => f.id)]).toEqual([[1], [2], []]);
  });
});

describe("the database's catalog", () => {
  it("is this file's, byte for byte as JSON", () => {
    // (the parts as the newest migration that sets them has them: v336 laid them, v339 made them easy to come by; the
    // windows as the newest that lays them)
    const dir = resolve(__dirname, "../../supabase");
    let files: string[] = [];
    try { files = readdirSync(dir).filter((f) => /^v\d+_.*\.sql$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1))); } catch { return; }
    const read = (f: string) => readFileSync(resolve(dir, f), "utf8");
    const partsFile = [...files].reverse().find((f) => read(f).includes("<krathong-parts>"));
    const windowsFile = [...files].reverse().find((f) => read(f).includes("<krathong-windows>"));
    if (!partsFile || !windowsFile) return;
    const sql = read(partsFile), wsql = read(windowsFile);
    const m = /<krathong-parts>\s*\n--\s*'(.+)'::jsonb/.exec(sql);
    const w = /<krathong-windows>\s*\n--\s*'(.+)'::jsonb/.exec(wsql);
    expect(m, "the <krathong-parts> block").toBeTruthy();
    expect(JSON.parse(m![1])).toEqual(catalogJson());
    expect(JSON.parse(w![1])).toEqual(LK.windows);
    // the comment blocks are the same JSON as the statement's
    expect(sql.split(m![1]).length - 1).toBe(2);
    expect(wsql.split(w![1]).length - 1).toBe(2);
    expect(PART.c_crystal.pay.length).toBeGreaterThan(5);
  });
});

describe("a krathong carried (the room's kt)", () => {
  const dyed: Design = { base: ["b_bread", 0, 3], ring: ["r_leaf", 0, 8], light: ["l_candle", 0], centre: ["c_sweets", 0, 10],
    trims: [["t_feather", 0, 1], ["t_feather", 0, 2]] };
  it("says a design's parts and colours, and reads them back", () => {
    const code = designCode(dyed);
    expect(KT_CODE.test(code)).toBe(true);
    const back = designFromCode(code)!;
    expect([back.base[0], colorOf(back.base), back.ring[0], colorOf(back.ring), back.light[0], colorOf(back.light)]).toEqual(["b_bread", 3, "r_leaf", 8, "l_candle", 0]);
    expect(back.trims.map((t) => [t[0], colorOf(t)])).toEqual([["t_feather", 1], ["t_feather", 2]]);
    expect(designCode(back)).toBe(code);
  });
  it("the room's pattern is the same as the code's", () => {
    const room = readFileSync(resolve(__dirname, "room.ts"), "utf8");
    expect(room.includes(KT_CODE.source)).toBe(true);
  });
  it("reads nothing from a code that is not one", () => {
    expect(designFromCode("")).toBeNull();
    expect(designFromCode("b_bread.3|r_leaf.8")).toBeNull();
    expect(designFromCode("nope.1|r_leaf.8|l_candle.0|c_sweets.0")).toBeNull();
    expect(designFromCode("b_bread.99|r_leaf.8|l_candle.0|c_sweets.0")).toBeNull();
    expect(designFromCode("<script>|a|b|c")).toBeNull();
  });
});
