import { describe, expect, it } from "vitest";
import {
  COMMAND_VERSION,
  createWorld,
  describeCivilization,
  executeCommand,
  getPendingEvent,
  step,
  type WorldState,
} from "@/engine";
import { evaluateActions } from "@/engine/actions";
import { activeEffects, modifiers, refreshEffects } from "@/engine/civilization";
import { scheduleEvent } from "@/engine/events";

function advance(world: WorldState, ticks: number) {
  const result = executeCommand(world, {
    type: "ADVANCE",
    version: COMMAND_VERSION,
    expectedRevision: world.revision,
    ticks,
  });
  if (!result.ok || !result.lastYear) throw new Error("advance failed");
  return { world: result.world, year: result.lastYear };
}

function choose(world: WorldState, choiceId: string) {
  const pending = getPendingEvent(world);
  if (!pending) throw new Error("missing event");
  const result = executeCommand(world, {
    type: "CHOOSE",
    version: COMMAND_VERSION,
    expectedRevision: world.revision,
    eventId: pending.eventId,
    choiceId,
  });
  if (!result.ok || !result.resolution) throw new Error("choice failed");
  expect(result.resolution.civilization).toEqual(
    pending.choices.find((c) => c.id === choiceId)?.civilization,
  );
  return { world: result.world, resolution: result.resolution };
}

describe("traits and timed effects", () => {
  it("applies innovation to exactly five harvests and keeps the trait", () => {
    const start = advance(createWorld(0), 2).world;
    const choice = choose(start, "study");
    expect(choice.resolution.civilization).toEqual({
      gained: ["scholars"],
      applied: { innovation: 7 },
      ended: [],
    });
    let world = choice.world;
    for (let year = 3; year <= 8; year++) {
      const control = advance({ ...world, effects: {} }, 1);
      const next = advance(world, 1);
      const bonus = year <= 7 ? world.resources.population * 0.04 : 0;
      expect(next.year.harvest - control.year.harvest).toBeGreaterThanOrEqual(Math.floor(bonus));
      expect(next.year.harvest - control.year.harvest).toBeLessThanOrEqual(Math.ceil(bonus));
      expect(next.world.effects.innovation).toBe(year < 7 ? 7 : undefined);
      expect(next.world.traits).toEqual(["scholars"]);
      world = next.world;
    }
    expect(start.traits).toEqual([]);
    expect(start.effects).toEqual({});
  });

  it("unlocks the academy, discounts research and refreshes duration without stacking", () => {
    const plain = advance(createWorld(0), 5).world;
    const scholars = advance(choose(advance(createWorld(0), 2).world, "study").world, 3).world;
    expect(getPendingEvent(plain)?.choices.map((c) => c.id)).not.toContain("academy");
    expect(
      executeCommand(plain, {
        type: "CHOOSE",
        version: 1,
        expectedRevision: 5,
        eventId: "0-5-market",
        choiceId: "academy",
      }),
    ).toEqual({ ok: false, error: "INVALID_CHOICE" });
    expect(describeCivilization(scholars).effects).toMatchObject([
      { id: "innovation", remainingYears: 2, active: true },
    ]);
    const academy = choose(scholars, "academy");
    expect(academy.resolution.changes.treasury).toBe(-35);
    expect(academy.resolution.civilization).toEqual({
      gained: ["stewardship"],
      applied: { innovation: 10 },
      ended: [],
    });
    expect(academy.world.traits).toEqual(["scholars", "stewardship"]);
    expect(modifiers(academy.world).researchLimit).toBe(5);
    expect(advance(academy.world, 5).world.effects).toEqual({});
    expect(scholars.effects).toEqual({ innovation: 7 });
  });

  it("commits no grant when the second action fails", () => {
    const market = advance(choose(advance(createWorld(0), 2).world, "study").world, 3).world;
    const poor = { ...market, resources: { ...market.resources, treasury: 34 } };
    const before = JSON.stringify(poor);
    expect(
      executeCommand(poor, {
        type: "CHOOSE",
        version: 1,
        expectedRevision: poor.revision,
        eventId: "0-5-market",
        choiceId: "academy",
      }),
    ).toEqual({ ok: false, error: "INVALID_CHOICE" });
    expect(JSON.stringify(poor)).toEqual(before);
  });

  it("uses community only after the first distribution and adjusts annual targets", () => {
    const start = advance(createWorld(0), 2).world;
    const first = choose(start, "share");
    expect(first.resolution.changes.food).toBe(-21);
    expect(first.world.traits).toEqual(["community"]);
    expect(evaluateActions(first.world, [{ type: "DISTRIBUTE", target: "food" }])).toMatchObject({
      changes: { food: -16 },
    });
    const normal = advance(createWorld(0), 20).world;
    const empowered = step({ ...normal, traits: ["community", "stewardship"] });
    const control = step(normal);
    expect(empowered.stats.happiness).toBeGreaterThan(control.stats.happiness);
    expect(empowered.stats.environment).toBeGreaterThan(control.stats.environment);
  });

  it("lets pioneers discuss expansion at 80% capacity", () => {
    const initial = createWorld(0);
    const ready: WorldState = {
      ...initial,
      age: "agricultural",
      tick: 10,
      revision: 10,
      eventRngState: 7,
      weather: "clear",
      stats: { ...initial.stats, technology: 35, stability: 65 },
      resources: { ...initial.resources, population: 224, food: 250, treasury: 200 },
    };
    expect(scheduleEvent(ready).pendingEvent).toBeNull();
    const pioneers: WorldState = { ...ready, traits: ["pioneers"] };
    expect(scheduleEvent(pioneers).pendingEvent).toBe("frontier");
    expect(evaluateActions(pioneers, [{ type: "EXPAND", target: "territory" }])).toMatchObject({
      changes: { treasury: -70 },
    });
  });

  it("unlocks the fair during a boom and raises sale proceeds", () => {
    const market = advance(createWorld(0), 58).world;
    const investment = choose(market, "invest").world;
    expect(investment.effects.boom).toBe(62);
    const harvest = step(investment);
    const control = { ...harvest, effects: {} };
    expect(getPendingEvent(harvest)?.choices.map((c) => c.id)).toContain("fair");
    expect(getPendingEvent(control)?.choices.map((c) => c.id)).not.toContain("fair");
    expect(choose(harvest, "fair").world.traits).toContain("community");
    const base = choose(control, "sell").resolution.changes.treasury;
    expect(choose(harvest, "sell").resolution.changes.treasury).toBe(Math.floor((base ?? 0) * 1.2));
    expect(advance(harvest, 1).year.revenue).toBeGreaterThan(advance(control, 1).year.revenue);
  });
});

describe("conditional effects and conflicts", () => {
  it("stacks independent multipliers before rounding and clears effects on extinction", () => {
    const start = createWorld(1);
    const effects = { unrest: null, boom: 4 };
    const combined = { ...start, effects };
    expect(modifiers(combined).revenuePercent).toBe(99);
    expect(modifiers(combined).stability).toBe(-4);
    expect(advance(combined, 1).year.revenue).toBe(10);
    expect(step({ ...combined, resources: { ...start.resources, population: 0 } }).effects).toEqual(
      {},
    );
  });

  it("can enter shortage from a decision before another tick passes", () => {
    const frontier = advance(createWorld(12345), 58).world;
    expect(frontier.resources.population).toBe(270);
    const expand = (food: number) =>
      choose({ ...frontier, resources: { ...frontier.resources, food } }, "settle");
    expect(expand(128).world.effects.scarcity).toBeUndefined();
    const settled = expand(127);
    expect(settled.world.resources.food).toBe(67);
    expect(settled.resolution.civilization.applied).toEqual({ scarcity: null });
    expect(settled.world.traits).toContain("pioneers");
  });

  it("enters and exits at different inclusive thresholds", () => {
    const initial = createWorld(42);
    function update(food: number, happiness: number, effects: WorldState["effects"]) {
      return refreshEffects({
        tick: 1,
        effects,
        resources: { ...initial.resources, food },
        stats: { ...initial.stats, happiness },
      });
    }
    expect(update(26, 51, {})).toEqual({});
    const both = update(25, 50, {});
    expect(both).toEqual({ scarcity: null, unrest: null });
    expect(update(74, 64, both)).toEqual(both);
    expect(update(75, 65, both)).toEqual({});
    expect(
      refreshEffects({
        ...initial,
        effects: both,
        resources: { ...initial.resources, population: 0 },
      }),
    ).toEqual({});
  });

  it("suppresses a boom while food is scarce, without pausing its clock", () => {
    const boom = choose(advance(createWorld(2), 70).world, "invest").world;
    const shortage = advance(boom, 2).world;
    expect(shortage.effects).toMatchObject({ boom: 74, scarcity: null });
    expect(describeCivilization(shortage).effects).toContainEqual(
      expect.objectContaining({ id: "boom", active: false, remainingYears: 2 }),
    );
    expect(modifiers(shortage).salePercent).toBe(100);
    const recovered = refreshEffects({
      ...shortage,
      resources: { ...shortage.resources, food: 300 },
      tick: 73,
    });
    expect(activeEffects(recovered)).toContain("boom");
    expect(advance(shortage, 2).world.effects.boom).toBeUndefined();
    expect(activeEffects({ unrest: null, innovation: 74, scarcity: null, boom: 74 })).toEqual([
      "scarcity",
      "innovation",
      "unrest",
    ]);
    expect(activeEffects({ boom: 74, scarcity: null, innovation: 74, unrest: null })).toEqual([
      "scarcity",
      "innovation",
      "unrest",
    ]);
  });

  it("allows a dispute under shortage even with high satisfaction and stability", () => {
    const start = advance(createWorld(0), 2).world;
    const ready = {
      ...start,
      eventRngState: 7,
      resources: { ...start.resources, food: 10 },
      lastEventTicks: {},
      pendingEvent: null,
    };
    expect(scheduleEvent(ready).pendingEvent).toBe("market");
    expect(scheduleEvent({ ...ready, effects: refreshEffects(ready) }).pendingEvent).toBe(
      "dispute",
    );
  });
});

describe("civilization state integrity", () => {
  it("rejects unknown, duplicated, noncanonical or expired entries", () => {
    const start = advance(createWorld(0), 2).world;
    for (const invalid of [
      { traits: ["community", "community"] },
      { traits: ["scholars", "community"] },
      { traits: ["fake"] },
      { effects: { missing: 4 } },
      { effects: { innovation: 2 } },
      { effects: { boom: 7 } },
      { effects: { unrest: 3 } },
      { effects: { scarcity: false } },
      { effects: { innovation: NaN } },
      { effects: { boom: null } },
      { effects: [] },
    ]) {
      expect(
        executeCommand({ ...start, ...invalid } as WorldState, {
          type: "ADVANCE",
          version: 1,
          expectedRevision: start.revision,
          ticks: 1,
        }),
      ).toEqual({ ok: false, error: "INVALID_WORLD" });
    }
  });

  it("preserves independent copies across rename, JSON replay and batched settlement", () => {
    const start = choose(advance(createWorld(0), 2).world, "study").world;
    Object.freeze(start.traits);
    Object.freeze(start.effects);
    const renamed = executeCommand(start, {
      type: "RENAME_WORLD",
      name: "나래",
      version: 1,
      expectedRevision: start.revision,
    });
    if (!renamed.ok) throw new Error(renamed.error);
    for (const copy of [step(start), renamed.world]) {
      expect(copy.traits).not.toBe(start.traits);
      expect(copy.effects).not.toBe(start.effects);
    }
    expect(renamed.world.effects).toEqual(start.effects);
    const replay = JSON.parse(JSON.stringify(advance(start, 3).world));
    expect(advance(replay, 97)).toStrictEqual(advance(start, 100));
  });
});
