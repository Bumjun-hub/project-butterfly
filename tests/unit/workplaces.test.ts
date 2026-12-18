import { expect, it } from "vitest";
import {
  beginning,
  record,
  createWorld,
  encodeSave,
  decodeSave,
  type WorldState,
  type Timeline,
  rewind,
} from "@/engine";
import { modifiers } from "@/engine/civilization";
import { settleResources } from "@/engine/resources";
import { updateStats } from "@/engine/stats";

function settle(world: WorldState, weather: WorldState["weather"] = "clear") {
  const bonuses = modifiers(world);
  const { balance, resources } = settleResources(world, weather, bonuses);
  return { balance, resources, stats: updateStats(world, resources, balance, weather, bonuses) };
}

it("credits work before consumption and upkeep, capped by actual losses and staffing", () => {
  const base = createWorld(0);
  const world: WorldState = { ...base, buildings: ["granary", "market", "water", "lab"] };
  const before = settle(base),
    after = settle(world);
  expect(after.resources.food - before.resources.food).toBe(12);
  expect(after.resources.treasury - before.resources.treasury).toBe(3);
  expect(after.balance.harvest - before.balance.harvest).toBe(8);
  const wet = settle(world, "rain");
  expect(wet.resources).toEqual(settle(base, "rain").resources);
  expect(wet.balance.work?.every((w) => w.status === "rain" && w.amount === 0)).toBe(true);
  const small = settle({ ...world, resources: { ...world.resources, population: 1, food: 1 } });
  expect(small.balance.spoiled).toBe(0);
  expect(small.balance.work?.map((w) => [w.status, w.amount])).toEqual([
    ["active", 1],
    ["vacant", 0],
    ["vacant", 0],
    ["vacant", 0],
  ]);
  expect(
    settle({ ...world, resources: { ...world.resources, population: 0 } }).balance.harvest,
  ).toBe(0);
});

it("raises targets within annual limits and extends the research ceiling", () => {
  const base = createWorld(0);
  const stats = {
    ...base.stats,
    economy: 51,
    technology: 32,
    security: 54,
    environment: 72,
    stability: 60,
  };
  for (const [building, key, value] of [
    ["smithy", "economy", 54],
    ["school", "technology", 32],
    ["post", "security", 54],
    ["forest", "environment", 72],
    ["council", "stability", 71],
  ] as const) {
    const world = { ...base, stats: { ...stats, [key]: value } };
    const improved = { ...world, buildings: [building] };
    expect(settle(improved).stats[key]).toBeGreaterThan(settle(world).stats[key]);
    expect(settle(improved, "rain").stats).toEqual(settle(world, "rain").stats);
  }
});

function act(t: Timeline, intent: Parameters<typeof record>[1]): Timeline {
  const result = record(t, intent);
  if (!result) throw Error("invalid command");
  const { world, year, decision, entries } = result;
  return { world, year, decision, history: [...t.history, ...entries] };
}
const advance = { type: "ADVANCE" } as const;
const sell = { type: "CHOOSE", eventId: "0-2-harvest", choiceId: "sell" } as const;
it("opens once on success, settles next year and validates the ledger on replay", () => {
  const offer = act(act(beginning(0), advance), advance);
  expect(record(offer, { ...sell, choiceId: "fake" })).toBeNull();
  expect(offer.world.buildings).toEqual([]);
  const chosen = act(offer, sell);
  expect(chosen.year?.work).toBeUndefined();
  expect(
    act({ ...offer, world: { ...offer.world, buildings: ["market"] } }, sell).world.buildings,
  ).toEqual(["market"]);
  const next = act(chosen, advance);
  const control = act({ ...chosen, world: { ...chosen.world, buildings: [] } }, advance);
  expect(next.world.rngState).toBe(control.world.rngState);
  expect(next.world.eventRngState).toBe(control.world.eventRngState);
  expect(next.world.resources.treasury - control.world.resources.treasury).toBe(3);
  expect(rewind(next.history, sell.eventId)?.world.buildings).toEqual([]);
  const text = encodeSave(next);
  expect(decodeSave(text)).toEqual({ ok: true, timeline: next });
  for (const changed of [
    text.replace('"amount":3', '"amount":99'),
    text.replace('["market"]', '["school"]'),
  ])
    expect(decodeSave(changed).ok).toBe(false);

  // A v5 year uses the unmodified balance even after a market decision.
  const old = JSON.stringify(JSON.parse(encodeSave(control)), (k, v: unknown) =>
    k === "buildings" ? undefined : k === "schemaVersion" ? 4 : k === "rulesVersion" ? 5 : v,
  );
  const result = decodeSave(old);
  if (!result.ok) throw Error(result.error);
  expect(result.timeline.year).toEqual(control.year);
  expect(result.timeline.world.buildings).toEqual(["market"]);
  const resumed = act(result.timeline, advance);
  expect(resumed.year?.work).toEqual([{ building: "market", status: "active", amount: 3 }]);
  expect(decodeSave(encodeSave(resumed))).toEqual({ ok: true, timeline: resumed });
});
