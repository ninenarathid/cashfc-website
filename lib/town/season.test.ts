import { describe, expect, it } from "vitest";
import { coldAt, snowAt, snowBand, winterAt, winterTint } from "./season";

/** A Bangkok wall-clock moment. */
const bkk = (y: number, m: number, d: number, h = 0, min = 0) => Date.UTC(y, m - 1, d, h, min) - 7 * 3_600_000;

describe("winter by the calendar", () => {
  it("runs from 15 December to 15 January, coming on and going over two days", () => {
    expect(winterAt(bkk(2026, 12, 14, 23, 59))).toBe(0);
    expect(winterAt(bkk(2026, 12, 15))).toBe(0);
    expect(winterAt(bkk(2026, 12, 16))).toBeCloseTo(0.5);
    expect(winterAt(bkk(2026, 12, 18, 12))).toBe(1);
    expect(winterAt(bkk(2026, 12, 31, 23, 59))).toBe(1);
    expect(winterAt(bkk(2027, 1, 1))).toBe(1);
    expect(winterAt(bkk(2027, 1, 15))).toBeCloseTo(0.5);
    expect(winterAt(bkk(2027, 1, 16))).toBe(0);
    expect(winterAt(bkk(2027, 6, 1))).toBe(0);
    // (every year, not this one only)
    expect(winterAt(bkk(2030, 12, 25))).toBe(1);
  });
});

describe("snow in spells", () => {
  it("is none out of season, and never more than the winter", () => {
    expect(snowAt(bkk(2026, 7, 1), 0)).toBe(0);
    for (let h = 0; h < 24 * 14; h++) {
      const at = bkk(2026, 12, 18) + h * 3_600_000 + 1_234_567;
      const s = snowAt(at, 1);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(1);
      expect(snowAt(at, 0.5)).toBeCloseTo(s * 0.5);
    }
  });
  it("comes on and dies away smoothly, and stops now and then", () => {
    let none = 0, most = 0, prev = snowAt(bkk(2026, 12, 18), 1);
    for (let m = 1; m < 60 * 24 * 14; m++) {
      const s = snowAt(bkk(2026, 12, 18) + m * 60_000, 1);
      // (a minute never changes it by more than a twentieth)
      expect(Math.abs(s - prev)).toBeLessThan(0.05);
      prev = s;
      if (s < 0.02) none++;
      most = Math.max(most, s);
    }
    expect(none).toBeGreaterThan(60);
    expect(most).toBeGreaterThan(0.8);
  });
  it("falls hardest late at night and before dawn", () => {
    expect(snowBand(2)).toBeGreaterThan(snowBand(14));
    expect(snowBand(23)).toBe(1);
    expect(snowBand(13)).toBe(0.5);
  });
});

describe("the cold and the light", () => {
  it("shows breath at night and in the morning, faintly in the afternoon", () => {
    expect(coldAt(bkk(2026, 12, 20, 6), 1)).toBe(1);
    expect(coldAt(bkk(2026, 12, 20, 22), 1)).toBe(1);
    expect(coldAt(bkk(2026, 12, 20, 14), 1)).toBeLessThan(0.5);
    expect(coldAt(bkk(2026, 12, 20, 6), 0)).toBe(0);
  });
  it("cools the hour's colour, greyer while it snows, and leaves it alone out of season", () => {
    expect(winterTint([255, 255, 255], 0, 0)).toEqual([255, 255, 255]);
    const cool = winterTint([255, 255, 255], 1, 0), snowing = winterTint([255, 255, 255], 1, 1);
    expect(cool[2]).toBe(255);
    expect(cool[0]).toBeLessThan(255);
    expect(snowing[0]).toBeLessThan(cool[0]);
    expect(snowing[2]).toBeGreaterThan(snowing[0]);
  });
});
