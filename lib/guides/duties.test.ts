import { describe, expect, it } from "vitest";
import { guideDuties } from "@/lib/guides/duties";

describe("guideDuties", () => {
  const all = guideDuties();

  it("offers an older savage floor by the party finder's own key, with its banner", () => {
    const m1 = all.find((d) => d.key === "leg:986");
    expect(m1?.label).toContain("AAC Light-heavyweight M1 (Savage)");
    expect(m1?.art).toMatch(/aac-light-heavyweight-m1-savage/);
  });

  it("leaves the other older raids and trials out", () => {
    const older = all.filter((d) => d.key.startsWith("leg:"));
    expect(older.length).toBeGreaterThan(0);
    expect(older.every((d) => d.label.endsWith("(Savage)"))).toBe(true);
  });

  it("still offers the chaotic alliance raid", () => {
    expect(all.some((d) => d.key === "cha:The Cloud of Darkness (Chaotic)")).toBe(true);
  });
});
