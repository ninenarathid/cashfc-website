import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { videosOf, type StepRow } from "./index";
import { NUMBERS, numberSequence, numberWindow } from "./numberMovement";
import cues from "./tells.json";

describe("numbered plans", () => {
  it("shows all eight assignments at each cue and seeks to the preparation for the chosen pair", () => {
    for (const plan of ["1211","1256","wormhole","chase","reverse","blaster"] as const) {
      for (const n of NUMBERS) {
        const { frames, turn, summary } = numberSequence(plan,n,"th");
        expect(summary).toBeTruthy();
        expect(frames[turn]).toBeDefined();
        for (const f of frames) {
          expect(f.positions).toHaveLength(8);
          expect(f.positions[n-1].every(p => p >= 0 && p <= 100)).toBe(true);
          expect(existsSync("public" + f.image)).toBe(true);
        }
        if (plan === "1211" || plan === "1256") {
          expect(frames).toHaveLength(10);
          expect(turn + 1).toBe((plan === "1211" ? [2,4,7,8] : [3,4,7,8])[Math.floor((n-1)/2)]);
          expect(summary).toContain(n % 2 ? "รับฟัน" : "รับพุ่ง");
          expect(summary).toContain(plan === "1211" || [1,2,5,6].includes(n) ? "เหนือ" : "ใต้");
          for (let i = 3; i <= 12; i++) expect(numberWindow(plan,i,10)).toEqual({first:i-3,last:i-3});
        }
      }
    }
  });

  it("mirrors the first bait without sending completed numbers out again", () => {
    const cw = numberSequence("chase", 1,"en");
    const ccw = numberSequence("reverse", 1,"en");
    expect(cw.summary).toContain("Go to B");
    expect(ccw.summary).toContain("Go to D");
    expect(cw.frames[1].positions[0][0]).toBeGreaterThan(50);
    expect(ccw.frames[1].positions[0][0]).toBeLessThan(50);
    for (const f of cw.frames.slice(5)) {
      for (const [x,y] of f.positions.slice(0,4)) expect(Math.hypot(x-50,y-50)).toBeLessThan(12);
    }
  });

  it("moves the dice and beams together for each landing and player direction", () => {
    for (let start = 0; start < 8; start++) for (const reverse of [false, true]) {
      const frames = numberSequence("blaster", 1, "en", start, reverse).frames;
      expect(existsSync("public" + frames[0].image)).toBe(true);
      for (const p of frames[0].positions) expect(p.every(v => v >= 0 && v <= 100)).toBe(true);
    }
    expect(numberSequence("blaster", 1, "en", 0, false).summary).toContain("B–3");
    expect(numberSequence("blaster", 1, "en", 0, true).summary).toContain("B–2");
  });
});

describe("visual cue credits", () => {
  it("keeps both the original video and replacement POV with the correct attribution", () => {
    for (const [name, clip] of Object.entries(cues)) {
      expect(clip.by).toBeTruthy();
      expect(clip.url).toMatch(/^https:\/\/youtu\.be\/[\w-]{11}\?t=\d+$/);
      expect(existsSync("public/guides/tells/" + name + ".gif")).toBe(true);
      expect(existsSync("public/guides/tells/" + name + ".webp")).toBe(true);
    }
    const step = { refs: [{ by:"Nukemaru", url:cues["limit-cut"].ref }] } as StepRow;
    expect(videosOf([step,step])).toEqual([
      { by:"Nukemaru", url:"https://youtu.be/AMdtMyvbPNs" },
      { by:"Fer", url:"https://youtu.be/MpamLo6Jl_g" },
    ]);
  });
});
