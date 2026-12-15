import { describe, expect, it } from "vitest";
import { CIVILIZATION_AGES, CORE_STATS, RESOURCES } from "@/engine/catalog";

describe("fixed MVP design contracts", () => {
  it("keeps exactly the six authorized core stats", () => {
    expect(CORE_STATS.map(({ id }) => id)).toEqual([
      "economy",
      "technology",
      "happiness",
      "security",
      "environment",
      "stability",
    ]);
  });

  it("keeps quantities separate from stats and limited to four resources", () => {
    expect(RESOURCES.map(({ id }) => id)).toEqual(["population", "food", "treasury", "territory"]);
    const statIds = new Set<string>(CORE_STATS.map(({ id }) => id));
    expect(RESOURCES.every(({ id }) => !statIds.has(id))).toBe(true);
  });

  it("keeps the three MVP ages in progression order", () => {
    expect(CIVILIZATION_AGES.map(({ id }) => id)).toEqual(["settlement", "agricultural", "urban"]);
  });
});
