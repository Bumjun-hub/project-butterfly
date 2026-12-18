import { describe, expect, it } from "vitest";
import {
  COMMAND_VERSION,
  createWorld,
  executeCommand,
  getPendingEvent,
  step,
  type WorldState,
} from "@/engine";
import { type Action, evaluateActions } from "@/engine/actions";
import { EVENTS } from "@/engine/event-catalog";
import { scheduleEvent } from "@/engine/events";

function advance(world: WorldState, ticks: number) {
  const result = executeCommand(world, {
    version: COMMAND_VERSION,
    type: "ADVANCE",
    expectedRevision: world.revision,
    ticks,
  });
  if (!result.ok) throw new Error(result.error);
  return result.world;
}

function choose(
  world: WorldState,
  choiceId: string,
  eventId = getPendingEvent(world)?.eventId ?? "",
) {
  return executeCommand(world, {
    version: COMMAND_VERSION,
    type: "CHOOSE",
    expectedRevision: world.revision,
    eventId,
    choiceId,
  });
}

describe("annual event scheduling", () => {
  it("uses the closing year and separates event randomness from weather", () => {
    const start = createWorld(0);
    const rain = advance(start, 2);
    expect(getPendingEvent(rain)).toMatchObject({ eventId: "0-2-harvest" });
    const other = advance({ ...start, eventRngState: 1234 }, 2);
    expect(other.eventRngState).not.toBe(rain.eventRngState);
    expect(other.rngState).toBe(rain.rngState);
    expect(other.stats).toEqual(rain.stats);
    expect(other.resources).toEqual(rain.resources);
    expect(step(rain).lastEventTicks).not.toBe(rain.lastEventTicks);
    expect(start.lastEventTicks).toEqual({});
  });

  it("adds a chance only after three quiet years without changing the RNG stream", () => {
    // State 4 draws 0.9236, in the extra band.
    const ready = {
      ...advance(createWorld(0), 2),
      pendingEvent: null,
      eventRngState: 4,
      tick: 12,
      revision: 12,
    };
    const early = scheduleEvent({ ...ready, lastEventTicks: { market: 9 } });
    const late = scheduleEvent({ ...ready, lastEventTicks: { market: 8 } });
    expect(early.pendingEvent).toBeNull();
    expect(late.pendingEvent).toBe("harvest");
    expect(late.eventRngState).toBe(early.eventRngState);
    expect(scheduleEvent({ ...ready, legacyEventsThrough: 12 }).pendingEvent).toBeNull();
    expect(scheduleEvent({ ...ready, legacyEventsThrough: 11 }).pendingEvent).toBe("harvest");
  });

  it("filters by threshold, priority, weighted ID order and exact cooldown boundary", () => {
    const world = advance(createWorld(0), 2);
    const ready = {
      ...world,
      tick: 12,
      revision: 12,
      pendingEvent: null,
      lastEventTicks: {},
      eventRngState: 7,
    };
    // State 7 draws 0.0117, state 9 draws 0.1987. Both fall inside the 25% gate.
    expect(scheduleEvent(ready).pendingEvent).toBe("harvest");
    expect(scheduleEvent({ ...ready, eventRngState: 9 }).pendingEvent).toBe("market");
    expect(scheduleEvent({ ...ready, eventRngState: 1 }).pendingEvent).toBeNull();
    expect(scheduleEvent({ ...ready, stats: { ...ready.stats, happiness: 55 } }).pendingEvent).toBe(
      "dispute",
    );
    expect(scheduleEvent({ ...ready, stats: { ...ready.stats, happiness: 56 } }).pendingEvent).toBe(
      "harvest",
    );
    expect(scheduleEvent({ ...ready, lastEventTicks: { harvest: 7 } }).pendingEvent).toBe("market");
    expect(scheduleEvent({ ...ready, lastEventTicks: { harvest: 6 } }).pendingEvent).toBe(
      "harvest",
    );
    expect(
      scheduleEvent({ ...ready, resources: { ...ready.resources, population: 0 } }).pendingEvent,
    ).toBeNull();
    expect(
      scheduleEvent({ ...ready, weather: "clear", resources: { ...ready.resources, treasury: 0 } })
        .pendingEvent,
    ).toBeNull();
  });

  it("keeps only one offer, expires it on advance and preserves it on rename", () => {
    const original = advance(createWorld(0), 2);
    const renamed = executeCommand(original, {
      type: "RENAME_WORLD",
      version: 1,
      name: "새 마을",
      expectedRevision: 2,
    });
    if (!renamed.ok) throw new Error(renamed.error);
    expect(getPendingEvent(renamed.world)).toEqual(getPendingEvent(original));
    expect(renamed.world.lastEventTicks).not.toBe(original.lastEventTicks);
    const later = step(renamed.world);
    expect(choose(later, "sell", "0-2-harvest")).toEqual({ ok: false, error: "STALE_EVENT" });
    expect(later.lastEventTicks.harvest).toBe(2);
  });

  it("checks each ordinary event against a naturally reachable occurrence", () => {
    const years = { harvest: 2, market: 5, drought: 16, frontier: 55, dispute: 272 };
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
    for (const event of EVENTS) {
      if ("requiresCause" in event) continue;
      const world = advance(createWorld(0), years[event.id]);
      expect(world.pendingEvent).toBe(event.id);
      expect(event.weight).toBeGreaterThan(0);
      expect(event.cooldown).toBeGreaterThan(0);
      expect(new Set(event.choices.map((c) => c.id)).size).toBe(event.choices.length);
      const offer = getPendingEvent(world);
      if (!offer) throw new Error("missing event");
      expect(offer.choices.length).toBeGreaterThanOrEqual(2);
      for (const choice of offer.choices) {
        expect(choice.prompt).toBeTruthy();
        expect(choice.risk).toBeTruthy();
        expect(choice.effects.length).toBeGreaterThan(0);
        expect(choose(world, choice.id).ok).toBe(true);
      }
    }
  });

  it("rejects corrupt event metadata before processing commands", () => {
    const world = advance(createWorld(0), 2);
    for (const invalid of [
      { eventRngState: NaN },
      { lastEventTicks: { unknown: 1 } },
      { lastEventTicks: { harvest: 3 } },
      { lastEventTicks: { harvest: 2, market: 2 } },
      { lastEventTicks: {} },
      { pendingEvent: "unknown" },
      { weather: "clear" },
    ]) {
      expect(choose({ ...world, ...invalid } as WorldState, "sell", "0-2-harvest")).toEqual({
        ok: false,
        error: "INVALID_WORLD",
      });
    }
  });
});

describe("choice validation and atomic execution", () => {
  it("replays a millennium of decisions without accumulating an unbounded event history", () => {
    function play(seed: number) {
      let world = createWorld(seed);
      let decisions = 0;
      for (let year = 1; year <= 1000; year++) {
        world = step(world);
        const event = getPendingEvent(world);
        if (!event) continue;
        const choice = event.choices[decisions % event.choices.length];
        if (!choice) throw new Error("missing choice");
        const result = choose(world, choice.id, event.eventId);
        if (!result.ok) throw new Error(result.error);
        world = result.world;
        decisions++;
      }
      expect(decisions).toBeGreaterThan(0);
      expect(world.revision).toBe(1000 + decisions);
      expect(Object.keys(world.lastEventTicks).length).toBeLessThanOrEqual(EVENTS.length);
      expect(Object.values(world.resources).every((n) => Number.isSafeInteger(n) && n >= 0)).toBe(
        true,
      );
      expect(Object.values(world.stats).every((n) => n >= 0 && n <= 100)).toBe(true);
      return world;
    }
    for (const seed of [0, 12345, 0xffff_ffff]) expect(play(seed)).toStrictEqual(play(seed));
  });

  it("reports net costs before selection and actual deltas after a compound action", () => {
    const world = advance(createWorld(0), 2);
    const preview = getPendingEvent(world)?.choices.find((c) => c.id === "study");
    expect(preview?.effects).toContainEqual({ target: "treasury", direction: "decrease", cost: 8 });
    const result = choose(world, "study");
    expect(result).toMatchObject({
      ok: true,
      lastYear: null,
      resolution: {
        eventId: "0-2-harvest",
        choiceId: "study",
        actions: ["TRADE", "RESEARCH"],
        changes: { food: -30, treasury: -8, technology: 3 },
      },
      world: {
        tick: 2,
        revision: 3,
        pendingEvent: null,
        resources: { food: 147, treasury: 45 },
        stats: { technology: 15 },
        rngState: world.rngState,
        eventRngState: world.eventRngState,
      },
    });
    expect(choose(JSON.parse(JSON.stringify(world)), "study")).toStrictEqual(result);
    expect(world).toEqual(advance(createWorld(0), 2));
  });

  it("cannot apply the same occurrence twice, even using the latest revision", () => {
    const world = advance(createWorld(42), 23);
    const command = {
      version: COMMAND_VERSION,
      type: "CHOOSE",
      expectedRevision: 23,
      eventId: "42-23-harvest",
      choiceId: "sell",
    } as const;
    const first = executeCommand(world, command);
    if (!first.ok) throw new Error(first.error);
    expect(executeCommand(first.world, command)).toEqual({ ok: false, error: "STALE_REVISION" });
    expect(choose(first.world, "sell", command.eventId)).toEqual({
      ok: false,
      error: "STALE_EVENT",
    });
    const recurrence = advance(first.world, 6);
    expect(recurrence.pendingEvent).toBe("harvest");
    expect(choose(recurrence, "sell", command.eventId)).toEqual({
      ok: false,
      error: "STALE_EVENT",
    });
    expect(choose(recurrence, "sell").ok).toBe(true);
    expect(choose(world, "unknown")).toEqual({ ok: false, error: "INVALID_CHOICE" });
    expect(choose(world, "sell", "0-23-harvest")).toEqual({ ok: false, error: "STALE_EVENT" });
  });

  it("rolls back the sale if the second action is unaffordable and hides that option", () => {
    const source = advance(createWorld(0), 2);
    const poor = { ...source, resources: { ...source.resources, treasury: 7 } };
    const before = JSON.stringify(poor);
    const actions: Action[] = [
      { type: "TRADE", target: "food" },
      { type: "RESEARCH", target: "farming" },
    ];
    expect(evaluateActions(poor, actions)).toEqual({ ok: false, error: "INSUFFICIENT_RESOURCES" });
    expect(getPendingEvent(poor)?.choices.map((c) => c.id)).toEqual(["share", "sell"]);
    expect(choose(poor, "study")).toEqual({ ok: false, error: "INVALID_CHOICE" });
    expect(JSON.stringify(poor)).toBe(before);
    const exact = { ...poor, resources: { ...poor.resources, treasury: 8 } };
    expect(choose(exact, "study")).toMatchObject({
      ok: true,
      world: { resources: { treasury: 0 } },
    });
    expect(evaluateActions(exact, [...actions].reverse()).ok).toBe(false);
  });

  it("guards targets, technology, capacity and stat bounds", () => {
    const world = createWorld(1);
    for (const action of [
      { type: "TRADE", target: "territory" },
      { type: "UNKNOWN", target: "food" },
    ]) {
      expect(evaluateActions(world, [action as Action])).toEqual({
        ok: false,
        error: "INVALID_ACTION",
      });
    }
    expect(evaluateActions(world, [{ type: "BUILD", target: "irrigation" }])).toEqual({
      ok: false,
      error: "PREREQUISITE",
    });
    expect(
      evaluateActions({ ...world, resources: { ...world.resources, treasury: 999 } }, [
        { type: "TAX", target: "market" },
      ]),
    ).toEqual({ ok: false, error: "CAPACITY" });
    expect(
      evaluateActions({ ...world, stats: { ...world.stats, happiness: 99, stability: 100 } }, [
        { type: "DISTRIBUTE", target: "food" },
      ]),
    ).toMatchObject({
      ok: true,
      changes: { happiness: 1 },
      stats: { happiness: 100, stability: 100 },
    });
  });

  it("replays different choices under the same weather and applies expanded capacity next year", () => {
    const world = advance(createWorld(12345), 58);
    const outcomes = ["settle", "protect", "council"].map((id) => {
      const choice = choose(world, id);
      if (!choice.ok) throw new Error(choice.error);
      const final = advance(choice.world, 42);
      expect(advance(advance(choice.world, 12), 30)).toStrictEqual(final);
      return final;
    });
    expect(outcomes.map((w) => w.resources.population)).toEqual([614, 450, 280]);
    expect(outcomes.map((w) => w.age)).toEqual(["urban", "urban", "agricultural"]);
    expect(new Set(outcomes.map((w) => w.rngState)).size).toBe(1);
    expect(new Set(outcomes.map((w) => w.eventRngState)).size).toBe(1);
    expect(world.resources.territory).toBe(1);
  });
});
