import { describe, expect, it } from "vitest";
import { COMMAND_VERSION, createWorld, executeCommand, step, type WorldState } from "@/engine";
import { LIMITS, nextAge } from "@/engine/rules";

function advance(world: WorldState, ticks = 1) {
  const result = executeCommand(world, {
    version: COMMAND_VERSION,
    type: "ADVANCE",
    expectedRevision: world.revision,
    ticks,
  });
  if (!result.ok) throw new Error(result.error);
  if (!result.lastYear) throw new Error("Expected annual accounts");
  return { world: result.world, year: result.lastYear };
}

describe("yearly settlement", () => {
  it("reconciles production, losses, population and the treasury every year", () => {
    let current = createWorld(12345);
    for (let n = 0; n < 500; n++) {
      const { world, year } = advance(current);
      const before = current.resources;
      const after = world.resources;
      expect(year.ageAtStart).toBe(current.age);
      expect(after.food).toBe(
        before.food + year.harvest - year.spoiled - year.consumed - year.foodOverflow,
      );
      expect(year.consumed + year.foodShortfall).toBe(before.population);
      expect(after.treasury).toBe(
        before.treasury + year.revenue - year.upkeepPaid - year.treasuryOverflow,
      );
      expect(after.population).toBe(before.population + year.births - year.deaths);
      expect(year.births).toBeLessThanOrEqual(Math.ceil(before.population * 0.02));
      expect(after.population).toBeLessThanOrEqual(year.capacity);
      current = world;
    }
  });

  it("applies the new weather to this year's harvest and rewards technology and healthy land", () => {
    const initial = createWorld(1);
    const dry = advance(initial);
    const wet = advance({ ...initial, rngState: 0 });
    const advanced = advance({ ...initial, stats: { ...initial.stats, technology: 40 } });
    const barren = advance({ ...initial, stats: { ...initial.stats, environment: 0 } });
    expect(initial.weather).toBe("rain");
    expect(dry.world.weather).toBe("clear");
    expect(wet.world.weather).toBe("rain");
    expect(wet.year.harvest).toBeGreaterThan(dry.year.harvest);
    expect(advanced.year.harvest).toBeGreaterThan(dry.year.harvest);
    expect(barren.year.harvest).toBeLessThan(dry.year.harvest);
  });

  it("lets hunger reduce population and trust without borrowing food or growing", () => {
    const start = createWorld(1);
    const { world, year } = advance({
      ...start,
      stats: { ...start.stats, environment: 0, technology: 0 },
      resources: { ...start.resources, food: 0 },
    });
    expect(year).toMatchObject({
      harvest: 51,
      consumed: 51,
      foodShortfall: 49,
      births: 0,
      deaths: 13,
    });
    expect(world.resources).toMatchObject({ population: 87, food: 0 });
    expect(world.stats.happiness).toBeLessThan(start.stats.happiness);
    expect(world.stats.stability).toBeLessThan(start.stats.stability);
    expect(world.stats.technology).toBe(0);
  });

  it("constrains growth by reserves, public satisfaction and land", () => {
    const start = createWorld(1);
    const poor = advance({ ...start, resources: { ...start.resources, food: 0 } });
    expect(poor.year.foodShortfall).toBe(0);
    expect(poor.year.births).toBe(0);
    expect(advance({ ...start, stats: { ...start.stats, happiness: 10 } }).year.births).toBe(0);
    const crowded = { ...start, resources: { ...start.resources, population: 160, food: 200 } };
    expect(step(crowded).resources.population).toBeLessThan(160);
    expect(
      step({ ...crowded, resources: { ...crowded.resources, territory: 2 } }).resources.population,
    ).toBeGreaterThan(160);
  });

  it("holds back research and weakens stability when upkeep cannot be paid", () => {
    const start = createWorld(1);
    const stats = { ...start.stats, security: 100, economy: 20, stability: 85 };
    const funded = advance({ ...start, stats });
    const insolvent = advance({ ...start, stats, resources: { ...start.resources, treasury: 0 } });
    expect(insolvent.year.unpaid).toBeGreaterThan(0);
    expect(insolvent.world.resources.treasury).toBe(0);
    expect(insolvent.world.stats.technology).toBeLessThan(funded.world.stats.technology);
    expect(insolvent.world.stats.stability).toBeLessThan(funded.world.stats.stability);
    expect(advance(start).year.upkeepPaid).toBeLessThan(funded.year.upkeepPaid);
    expect(step({ ...start, stats: { ...stats, economy: 100 } }).stats.environment).toBeLessThan(
      funded.world.stats.environment,
    );
  });

  it("accounts for both storage limits without overflowing at supported extremes", () => {
    const start = createWorld(42);
    const { world, year } = advance({
      ...start,
      resources: { ...LIMITS, territory: 1 },
    });
    expect(world.resources.food).toBe(300);
    expect(world.resources.treasury).toBe(1000);
    expect(year.foodOverflow).toBeGreaterThan(0);
    expect(year.treasuryOverflow).toBeGreaterThan(0);
    expect(Object.values(world.resources).every((n) => Number.isSafeInteger(n) && n >= 0)).toBe(
      true,
    );
    expect(Object.values(world.stats).every((n) => n >= 0 && n <= 100)).toBe(true);
  });

  it("does not produce people, crops, taxes or research after extinction", () => {
    const start = createWorld(0);
    const empty = { ...start, resources: { ...start.resources, population: 0 } };
    const { world, year } = advance(empty, 100);
    expect(year).toMatchObject({ births: 0, deaths: 0, harvest: 0, revenue: 0, unpaid: 0 });
    expect(world.stats).toEqual(empty.stats);
    expect(world.resources).toEqual({ ...empty.resources, food: 0 });
  });
});

describe("age requirements", () => {
  it("uses inclusive thresholds, never skips an age and never regresses", () => {
    const initial = createWorld(0);
    const stats = { ...initial.stats, technology: 18, stability: 45 };
    const resources = { ...initial.resources, population: 120, food: 160, treasury: 60 };
    expect(nextAge("settlement", stats, resources)).toBe("agricultural");
    for (const missing of [{ technology: 17 }, { economy: 29 }, { stability: 44 }]) {
      expect(nextAge("settlement", { ...stats, ...missing }, resources)).toBe("settlement");
    }
    for (const missing of [{ population: 114 }, { food: 159 }, { treasury: 59 }]) {
      expect(nextAge("settlement", stats, { ...resources, ...missing })).toBe("settlement");
    }
    const city = { ...stats, technology: 42, economy: 48, stability: 55 };
    const surplus = { ...resources, population: 192, food: 352, treasury: 120 };
    expect(nextAge("settlement", city, surplus)).toBe("agricultural");
    expect(nextAge("agricultural", city, surplus)).toBe("urban");
    expect(nextAge("agricultural", city, { ...surplus, food: 351 })).toBe("agricultural");
    expect(nextAge("urban", initial.stats, initial.resources)).toBe("urban");
  });

  it("uses the closing balances and applies the larger capacity the following year", () => {
    const { world, year } = advance(createWorld(12345), 29);
    expect(world.age).toBe("agricultural");
    expect(year).toMatchObject({ ageAtStart: "settlement", capacity: 150 });
    expect(advance(world).year.capacity).toBe(280);
  });

  it("allows distinct development paths at the same tick, with repeatable closing accounts", () => {
    const early = advance(createWorld(42), 100);
    const late = advance(createWorld(12345), 100);
    expect(early.world.age).toBe("urban");
    expect(late.world.age).toBe("agricultural");
    expect(late.world.resources).toEqual({
      population: 280,
      food: 235,
      treasury: 331,
      territory: 1,
    });
    expect(advance(advance(createWorld(12345), 99).world)).toStrictEqual(late);
  });
});
