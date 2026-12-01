import { describe, expect, it } from "vitest";
import {
  DEFAULT_RUN_MINUTES, FOOD_MINUTES, RUN_MINUTES, SHAPE_SIZE, clashFor, fmtFood,
  fmtLength, fmtRuns, foodToMinutes, headcount, heldSeat, isFull, mapsToMinutes,
  minutesToFood, minutesToRuns, resolveParty, runsToMinutes, shapeFits,
  shortfallOf, slotsOf,
} from "@/lib/party";
import type { Flex, Floater, Party, Shape, SlotTaken } from "@/lib/party";

/**
 * The arithmetic and the seat maths behind a listing.
 *
 * shapeFits is worth the most here: it is asked while somebody is editing a
 * party that already has people in it, and the cost of getting it wrong is a
 * member silently losing their seat after a save.
 */

const SHAPES: Shape[] = ["light", "four", "full", "eight", "alliance", "open"];

describe("the seats a shape has", () => {
  it("agrees with SHAPE_SIZE for every shape", () => {
    for (const shape of SHAPES) {
      expect(slotsOf(shape)).toHaveLength(SHAPE_SIZE[shape]);
    }
  });

  it("gives every seat a distinct id", () => {
    for (const shape of SHAPES) {
      const ids = slotsOf(shape).map((s) => s.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("has no seats at all for an open party", () => {
    expect(slotsOf("open")).toEqual([]);
  });

  it("numbers a headcount rather than naming roles", () => {
    const four = slotsOf("four");
    expect(four.map((s) => s.id)).toEqual(["1", "2", "3", "4"]);
    expect(four.every((s) => s.free)).toBe(true);
    expect(slotsOf("eight").map((s) => s.id))
      .toEqual(["1", "2", "3", "4", "5", "6", "7", "8"]);
  });

  it("names the four of a light party", () => {
    expect(slotsOf("light").map((s) => s.id)).toEqual(["Tank", "Heal", "D1", "D2"]);
    expect(slotsOf("light").map((s) => s.role))
      .toEqual(["tank", "healer", "dps", "dps"]);
    expect(slotsOf("light").some((s) => s.free)).toBe(false);
  });

  it("names the eight of a full party", () => {
    expect(slotsOf("full").map((s) => s.id))
      .toEqual(["MT", "ST", "H1", "H2", "D1", "D2", "D3", "D4"]);
    expect(slotsOf("full").filter((s) => s.role === "tank")).toHaveLength(2);
    expect(slotsOf("full").filter((s) => s.role === "healer")).toHaveLength(2);
    expect(slotsOf("full").filter((s) => s.role === "dps")).toHaveLength(4);
  });

  /*
   * An alliance is the eight-player party three times over, and a seat carries
   * its wing so B-H2 is not the same chair as A-H2.
   */
  it("builds an alliance as three wings of the same eight", () => {
    const seats = slotsOf("alliance");
    expect(seats).toHaveLength(24);
    expect(seats[0].id).toBe("A-MT");
    expect(seats[0].wing).toBe("A");
    expect(seats.at(-1)?.id).toBe("C-D4");
    for (const wing of ["A", "B", "C"]) {
      expect(seats.filter((s) => s.wing === wing)).toHaveLength(8);
    }
  });
});

describe("whether a party can change shape without losing anybody", () => {
  /*
   * The change people actually make: an extreme becomes a savage tier, eight
   * players either way, and everybody keeps the chair they are in.
   */
  it("allows a full party to stay full", () => {
    expect(shapeFits("full", { MT: 1, H1: 1, D1: 1 })).toBe(true);
  });

  it("allows any shape when nobody is sitting", () => {
    for (const shape of SHAPES) expect(shapeFits(shape, {})).toBe(true);
  });

  it("refuses to shrink below the number of people sitting", () => {
    const six = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 };
    expect(shapeFits("eight", six)).toBe(true);
    expect(shapeFits("four", six)).toBe(false);
  });

  /*
   * The condition that is easy to miss, and the reason "the new shape is bigger"
   * is not the test. An alliance has 24 seats to a full party's 8, but its seats
   * are named A-MT and A-H1 — so the MT of a full party has no chair in it, and
   * growing the party would drop them.
   */
  it("refuses a bigger shape that does not contain the seats in use", () => {
    expect(SHAPE_SIZE.alliance).toBeGreaterThan(SHAPE_SIZE.full);
    expect(shapeFits("alliance", { MT: 1 })).toBe(false);
    expect(shapeFits("alliance", { "A-MT": 1 })).toBe(true);
  });

  it("refuses a same-size shape whose seats are named differently", () => {
    expect(SHAPE_SIZE.light).toBe(SHAPE_SIZE.four);
    expect(shapeFits("four", { Tank: 1 })).toBe(false);
    expect(shapeFits("light", { 1: 1 })).toBe(false);
  });

  /*
   * A party with no seats holds everybody, so it fits only if nobody is sat
   * down — there would be no chair left to be in.
   */
  it("lets an open party take nobody and refuses it anybody", () => {
    expect(shapeFits("open", {})).toBe(true);
    expect(shapeFits("open", { MT: 1 })).toBe(false);
  });

  /* People waiting without a seat still have to fit in what is left over. */
  it("counts the people standing as well as the people sitting", () => {
    expect(shapeFits("full", { MT: 1, H1: 1 }, [1, 2, 3, 4, 5, 6])).toBe(true);
    expect(shapeFits("full", { MT: 1, H1: 1 }, [1, 2, 3, 4, 5, 6, 7])).toBe(false);
  });
});

describe("an evening measured in food", () => {
  it("is thirty minutes to the serving", () => {
    expect(FOOD_MINUTES).toBe(30);
    expect(foodToMinutes(1)).toBe(30);
    expect(foodToMinutes(3)).toBe(90);
  });

  it("round-trips a whole number of servings", () => {
    for (const food of [1, 2, 3, 6, 12]) {
      expect(minutesToFood(foodToMinutes(food))).toBe(food);
    }
  });

  it("keeps the half serving people actually say", () => {
    expect(foodToMinutes(2.5)).toBe(75);
    expect(minutesToFood(75)).toBe(2.5);
  });

  it("writes it the way a listing reads", () => {
    expect(fmtFood(90)).toBe("3 food");
    expect(fmtFood(75)).toBe("2.5 food");
    expect(fmtFood(30)).toBe("1 food");
  });
});

describe("an evening measured in runs", () => {
  it("uses the minutes the content actually takes", () => {
    expect(runsToMinutes(3, "extreme")).toBe(60);
    expect(runsToMinutes(3, "savage")).toBe(90);
    expect(runsToMinutes(2, "ultimate")).toBe(90);
  });

  it("falls back to the default for content with no figure of its own", () => {
    expect(runsToMinutes(2, undefined)).toBe(2 * DEFAULT_RUN_MINUTES);
    expect(RUN_MINUTES.savage).toBe(30);
  });

  /*
   * Clamped at both ends: a listing cannot claim a five-minute evening, and
   * nothing on the board runs longer than a day.
   */
  it("never goes below fifteen minutes or above a day", () => {
    expect(runsToMinutes(0, "savage")).toBe(15);
    expect(runsToMinutes(-5, "savage")).toBe(15);
    expect(runsToMinutes(9999, "savage")).toBe(1440);
  });

  it("never reads back as fewer than one run", () => {
    expect(minutesToRuns(0, "savage")).toBe(1);
    expect(minutesToRuns(1, "savage")).toBe(1);
    expect(minutesToRuns(90, "savage")).toBe(3);
  });

  it("round-trips a plausible number of runs", () => {
    for (const kind of ["extreme", "savage", "ultimate", "dungeon"] as const) {
      for (const runs of [1, 2, 3, 4]) {
        expect(minutesToRuns(runsToMinutes(runs, kind), kind)).toBe(runs);
      }
    }
  });

  it("writes one run without an s", () => {
    expect(fmtRuns(1)).toBe("1 run");
    expect(fmtRuns(3)).toBe("3 runs");
    expect(fmtRuns(0)).toBe("0 runs");
  });
});

describe("how long the board privately gives a map night", () => {
  it("assumes two maps each when the listing does not say", () => {
    expect(mapsToMinutes(undefined)).toBe(90);
  });

  it("scales with how many each person brings", () => {
    expect(mapsToMinutes(4)).toBe(180);
  });

  /*
   * Never less than an hour: filing a party as history while people are still
   * portalling is the expensive direction of this guess.
   */
  it("gives at least an hour and at most a day", () => {
    expect(mapsToMinutes(1)).toBe(60);
    expect(mapsToMinutes(0)).toBe(60);
    expect(mapsToMinutes(999)).toBe(1440);
  });
});

describe("saying a length out loud", () => {
  it.each([
    [0, "0m"],
    [45, "45m"],
    [60, "1h"],
    [90, "1h 30m"],
    [120, "2h"],
    [150, "2h 30m"],
    [1440, "24h"],
  ])("writes %i minutes as %s", (minutes, want) => {
    expect(fmtLength(minutes)).toBe(want);
  });
});

describe("where somebody is, for the lead moving them", () => {
  const at = "2026-09-28T12:00:00Z";
  /*
   * An eight-man with MT held, and one person flexing who can only play ST —
   * so the resolver draws her in ST, a chair she does not hold.
   */
  const party: Party = {
    id: "1", contentKey: "ex:test", shape: "full", startsAt: at,
    lengthMinutes: 60, lengthUnit: "hours", ownerCharacterId: 1, createdAt: at,
    closed: ["H1", "H2", "D1", "D2", "D3", "D4"],
    seats: {
      MT: { characterId: 1, name: "Lead Person", avatar: null, confirmedAt: at, seatRowId: 10 },
    },
    floating: [
      { characterId: 2, name: "Aqua Eleison", avatar: null, confirmedAt: at,
        seatRowId: 11, flex: { seats: ["ST"] } },
    ],
  };

  it("finds the seat a row holds", () => {
    expect(heldSeat(party, 10)).toBe("MT");
  });

  /*
   * Drawn in ST and holding nothing: a swap with her sends the other person
   * to Flex, not into a chair nobody was ever in.
   */
  it("says Flex for somebody the board only draws in a seat", () => {
    expect(resolveParty(party).seats.ST?.name).toBe("Aqua Eleison");
    expect(heldSeat(party, 11)).toBeNull();
    expect(heldSeat(party, undefined)).toBeNull();
  });

  /*
   * The seat she is drawn in still knows her row, which is what lets the lead
   * press it and move her like anybody sitting down.
   */
  it("keeps the row on a seat the resolver filled", () => {
    expect(resolveParty(party).seats.ST?.seatRowId).toBe(11);
  });
});

describe("more people on Flex than there are seats", () => {
  const at = (n: number) => `2026-12-01T0${n}:00:00Z`;
  const sit = (n: number, flex?: Flex): SlotTaken => ({
    characterId: n, name: `seat ${n}`, avatar: null, confirmedAt: at(0),
    seatRowId: n, ...(flex ? { flex } : {}),
  });
  /** On Flex, in the order given: `n` is when they said yes. */
  const flexing = (n: number, flex: Flex): Floater => ({
    characterId: 100 + n, name: `flex ${n}`, avatar: null, confirmedAt: at(n),
    seatRowId: 100 + n, flex,
  });
  const full = (gone: string[], floating: Floater[]): Party => ({
    id: "115", contentKey: "ult:test", shape: "full", startsAt: at(9),
    lengthMinutes: 180, lengthUnit: "hours", ownerCharacterId: 1, createdAt: at(0),
    seats: Object.fromEntries(slotsOf("full").filter((s) => !gone.includes(s.id))
      .map((s, i) => [s.id, sit(i + 1)])),
    floating,
  });
  const names = (list: Floater[]) => list.map((f) => f.name);

  /* Eight in their seats, and the next player let in before anybody leaves. */
  it("counts the ninth person as a reserve, not as 9/8", () => {
    const p = full([], [flexing(1, { seats: ["MT"] })]);
    expect(headcount(p)).toEqual({ here: 8, seats: 8, spare: 1 });
    expect(names(resolveParty(p).spare)).toEqual(["flex 1"]);
    expect(isFull(p)).toBe(true);
  });

  /* Party 115: MT empty, one person on Flex anywhere, another asked to MT. */
  it("seats the person on Flex until somebody sits in that chair", () => {
    const roxas = flexing(1, { all: true });
    const before = full(["MT"], [roxas]);
    expect(resolveParty(before).seats.MT?.name).toBe("flex 1");
    expect(headcount(before)).toEqual({ here: 8, seats: 8, spare: 0 });

    const after = { ...before, seats: { ...before.seats, MT: sit(50) } };
    expect(resolveParty(after).seats.MT?.name).toBe("seat 50");
    expect(headcount(after)).toEqual({ here: 8, seats: 8, spare: 1 });
  });

  it("does not let a reserve who cannot heal hide an empty healer seat", () => {
    const dps: Flex = { roles: ["dps"] };
    const p = full(["H1", "H2"], [1, 2, 3].map((n) => flexing(n, dps)));
    const cut = shortfallOf(p);
    expect(cut.total).toBe(2);
    expect(cut.need).toEqual({ tank: 0, healer: 2, dps: 0 });
    expect(cut.most).toEqual({ tank: 0, healer: 2, dps: 0 });
    expect(headcount(p)).toEqual({ here: 6, seats: 8, spare: 3 });
    expect(isFull(p)).toBe(false);
  });

  /* A narrower offer is placed first, and must not put out an earlier yes. */
  it("gives the seats to whoever said yes first", () => {
    const p = full(["MT", "ST"], [
      flexing(1, { all: true }), flexing(2, { all: true }), flexing(3, { seats: ["MT"] }),
    ]);
    const res = resolveParty(p);
    expect([res.seats.MT?.name, res.seats.ST?.name].sort()).toEqual(["flex 1", "flex 2"]);
    expect(names(res.spare)).toEqual(["flex 3"]);
  });

  it("does not draw a reserve as a maybe on somebody else's seat", () => {
    const tank: Flex = { seats: ["MT", "ST"] };
    const p = full(["MT", "ST", "H1"], [1, 2, 3, 4].map((n) => flexing(n, tank)));
    const res = resolveParty(p);
    expect(names(res.spare)).toEqual(["flex 3", "flex 4"]);
    expect(names(res.maybe.MT)).toEqual(["flex 1", "flex 2"]);
    expect(names(res.loose)).toEqual(["flex 1", "flex 2", "flex 3", "flex 4"]);
    expect(res.wanted).toBe(1);
  });

  /* H2 offered to tank, so a healer on Flex has a chair: they are no reserve. */
  it("counts a chair somebody has offered to leave", () => {
    const p = full(["MT", "D4"], [
      flexing(1, { seats: ["H2"] }), flexing(2, { seats: ["D4"] }), flexing(3, { seats: ["D4"] }),
    ]);
    p.seats.H2 = sit(60, { seats: ["MT"] });
    expect(names(resolveParty(p).spare)).toEqual(["flex 3"]);
    expect(headcount(p)).toEqual({ here: 8, seats: 8, spare: 1 });
  });

  /*
   * The lead's swap: the old tank moved out to Flex, where they have named
   * nothing, and the new one asked about MT. The seat is the new one's, though
   * the old one said yes long before.
   */
  it("gives a seat to whoever it was cleared for", () => {
    const p = full(["MT"], [flexing(1, {}), flexing(2, { seats: ["MT"] })]);
    const res = resolveParty(p);
    expect(res.seats.MT?.name).toBe("flex 2");
    expect(names(res.spare)).toEqual(["flex 1"]);
    expect(headcount(p)).toEqual({ here: 8, seats: 8, spare: 1 });
  });

  /* Party 222: asked about A-D3, which somebody else took. Seven of 24. */
  it("calls nobody a reserve while there is a seat for everybody", () => {
    const p: Party = {
      ...full([], []), shape: "alliance",
      seats: Object.fromEntries(["A-MT", "A-H1", "A-H2", "A-D1", "A-D3", "A-D4"]
        .map((id, i) => [id, sit(i + 1)])),
      floating: [flexing(1, { seats: ["A-D3"] })],
    };
    expect(headcount(p)).toEqual({ here: 7, seats: 24, spare: 0 });
    expect(resolveParty(p).spare).toEqual([]);
    expect(resolveParty(p).wanted).toBe(17);
  });

  it("has no reserves where there are no seats to be past", () => {
    const p: Party = {
      ...full([], []), shape: "open", seats: {},
      floating: [1, 2, 3].map((n) => flexing(n, {})),
    };
    expect(headcount(p)).toEqual({ here: 3, seats: 0, spare: 0 });
    expect(isFull(p)).toBe(false);
  });

  /*
   * Whatever is in it: how full it is and what it is short of add up to its
   * seats, and nobody is lost or counted twice.
   */
  it("always adds up", () => {
    let seed = 115;
    const rnd = (n: number) => {
      seed = Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x6d2b79f5 | 0;
      return Math.abs(seed) % n;
    };
    const ids = slotsOf("full").map((s) => s.id);
    const offer = (): Flex => {
      const kind = rnd(6);
      if (kind === 0) return { all: true };
      if (kind === 1) return { roles: [(["tank", "healer", "dps"] as const)[rnd(3)]] };
      if (kind === 2) return {};
      return { seats: ids.filter(() => rnd(3) === 0) };
    };
    for (let round = 0; round < 3000; round++) {
      const gone = ids.filter(() => rnd(3) === 0);
      const p = full(gone, Array.from({ length: rnd(8) }, (_, i) => flexing(i + 1, offer())));
      for (const id of Object.keys(p.seats)) if (rnd(4) === 0) p.seats[id].flex = offer();
      p.closed = gone.filter(() => rnd(4) === 0);

      const res = resolveParty(p);
      const { here, seats, spare } = headcount(p);
      const inside = Object.keys(p.seats).length + p.floating!.length;
      expect(here + spare).toBe(inside);
      expect(here + res.wanted).toBe(seats);
      expect(Object.keys(res.seats).length + res.loose.length).toBe(inside);

      expect(res.spare.length > 0).toBe(inside > seats);

      // What each role is short of, for the parties this is new to. Under the
      // seats it is counted as it always was.
      if (!res.spare.length) continue;
      const cut = shortfallOf(p);
      const said = cut.need.tank + cut.need.healer + cut.need.dps + cut.free + cut.spare;
      expect(said).toBe(cut.total);
      for (const r of ["tank", "healer", "dps"] as const) {
        expect(cut.most[r]).toBeGreaterThanOrEqual(cut.need[r]);
        expect(cut.most[r]).toBeLessThanOrEqual(cut.total);
      }
    }
  });
});

describe("whether another party is in the way of joining this one", () => {
  const now = Date.parse("2026-12-01T13:00:00Z");
  const hour = (n: number) => new Date(now + n * 3_600_000).toISOString();
  const mine = (over: Partial<Party>): Party => ({
    id: "1", contentKey: "ex:test", shape: "light", startsAt: hour(1),
    lengthMinutes: 120, lengthUnit: "hours", ownerCharacterId: 9, createdAt: hour(-9),
    seats: {
      Tank: { characterId: 7, name: "Reader", avatar: null, confirmedAt: hour(-8) },
    },
    ...over,
  });
  const wanted = { startsAt: hour(2), lengthMinutes: 60 };
  const clash = (over: Partial<Party>, when = wanted) =>
    clashFor([mine(over)], 7, when, "2", now)?.id ?? null;

  it("is, when it is still to come at the same hours", () => {
    expect(clash({})).toBe("1");
  });

  it("is not once it has begun, however long the listing says it runs", () => {
    expect(clash({ startsAt: hour(-1), lengthMinutes: 600 })).toBeNull();
    expect(clash({ startsAt: hour(0), lengthMinutes: 600 })).toBeNull();
  });

  it("is not once it has been closed, or called either way", () => {
    expect(clash({ endedAt: hour(-0.1) })).toBeNull();
    expect(clash({ outcome: "success" })).toBeNull();
  });

  it("still is, for joining a party already running across it", () => {
    expect(clash({}, { startsAt: hour(-1), lengthMinutes: 180 })).toBe("1");
  });

  it("is not, back to back or for somebody not in it", () => {
    expect(clash({}, { startsAt: hour(3), lengthMinutes: 60 })).toBeNull();
    expect(clashFor([mine({})], 8, wanted, "2", now)).toBeNull();
  });
});
