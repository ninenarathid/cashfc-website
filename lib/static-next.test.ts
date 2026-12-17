import { describe, expect, it } from "vitest";
import { bangkokParts, fromBangkok, nextState, quickDays, usualTime } from "./static-next";

// 2026-12-17 15:00 in Bangkok.
const NOW = Date.parse("2026-12-17T08:00:00Z");

describe("the Thai clock", () => {
  it("reads an instant as Bangkok's date and time", () => {
    expect(bangkokParts("2026-12-17T13:30:00Z")).toEqual({ date: "2026-12-17", time: "20:30" });
    expect(bangkokParts("2026-12-17T18:00:00Z")).toEqual({ date: "2026-12-18", time: "01:00" });
  });
  it("turns a Thai date and time back into the instant", () => {
    expect(fromBangkok("2026-12-17", "20:30")).toBe("2026-12-17T13:30:00.000Z");
    expect(fromBangkok("2026-12-18", "01:00")).toBe("2026-12-17T18:00:00.000Z");
  });
  it("refuses what is not a date", () => {
    expect(fromBangkok("2026-02-31", "20:00")).toBeNull();
    expect(fromBangkok("2026-12-17", "25:00")).toBeNull();
    expect(fromBangkok("17/12/2026", "20:00")).toBeNull();
  });
  it("keeps the usual hour", () => {
    expect(usualTime("2026-12-17T13:30:00Z")).toBe("20:30");
  });
});

describe("nextState", () => {
  const p = (startsAt: string) => ({ startsAt, lengthMinutes: 180 });
  it("is ahead before the start, playing until its planned end, past after", () => {
    expect(nextState(p("2026-12-17T13:30:00Z"), NOW)).toBe("ahead");
    expect(nextState(p("2026-12-17T07:00:00Z"), NOW)).toBe("playing");
    expect(nextState(p("2026-12-16T13:30:00Z"), NOW)).toBe("past");
  });
});

describe("quickDays", () => {
  it("offers today, tomorrow and the day after while today's hour is still ahead", () => {
    expect(quickDays("20:30", NOW)).toEqual(["2026-12-17", "2026-12-18", "2026-12-19"]);
  });
  it("starts from tomorrow once today's hour has gone", () => {
    expect(quickDays("10:00", NOW)).toEqual(["2026-12-18", "2026-12-19", "2026-12-20"]);
  });
});
