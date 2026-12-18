import { describe, expect, it } from "vitest";
import {
  beginning,
  causeGraph,
  causePath,
  decodeSave,
  diff,
  encodeSave,
  executeCommand,
  fork,
  getPendingEvent,
  record,
  rewind,
  root,
  step,
  type Timeline,
  type WorldState,
} from "@/engine";
import { causeFor, settleConsequences, validConsequences } from "@/engine/consequences";

function play(tick: number, choices: Record<number, string> = {}, start = beginning(0)) {
  let current = start;
  function apply(intent: Parameters<typeof record>[1]) {
    const result = record(current, intent);
    if (!result) throw new Error(JSON.stringify(intent));
    current = {
      world: result.world,
      year: result.year,
      decision: result.decision,
      history: [...current.history, ...result.entries],
    };
  }
  while (current.world.tick < tick) {
    apply({ type: "ADVANCE" });
    const choiceId = choices[current.world.tick];
    if (choiceId)
      apply({ type: "CHOOSE", choiceId, eventId: getPendingEvent(current.world)?.eventId ?? "" });
  }
  return current;
}

const study = { 2: "study" };
const academy = { ...study, 5: "academy" };
const first = "0-2-harvest/study/research";
function settle(
  world: WorldState,
  stats: Partial<WorldState["stats"]>,
  resources: Partial<WorldState["resources"]> = {},
) {
  return settleConsequences(
    world,
    { ...world.stats, ...stats },
    { ...world.resources, ...resources },
  );
}
describe("past choices and year-end consequences", () => {
  it("settles once per source, preserves RNG draws and collects intervening years in order", () => {
    const { world } = play(5, academy);
    const result = executeCommand(world, {
      version: 1,
      expectedRevision: world.revision,
      type: "ADVANCE",
      ticks: 11,
    });
    if (!result.ok) throw new Error(result.error);
    expect(result.impacts?.map((i) => i.tick)).toEqual([8, 11, 15]);
    expect(result.world).toEqual(play(16, academy).world);
    const baseline = play(16).world;
    expect(result.world.eventRngState).toBe(baseline.eventRngState);
    expect(result.world.rngState).toBe(baseline.rngState);
    expect(getPendingEvent(result.world)?.cause?.id).toBe(first);
    expect(step(result.world).consequences.map((s) => s.eventId)).toEqual(["0-5-market"]);
  });
  it("uses the closing balances, handles interruption and records only effective deltas", () => {
    const { world } = play(7, study);
    expect(settle(world, { stability: 39 }).impacts[0]?.status).toBe("cancelled");
    expect(settle(world, {}, { population: 0 }).consequences).toEqual([]);
    expect(
      settle(world, { technology: 99, stability: 40 }, { food: 0 }).impacts[0]?.changes,
    ).toEqual({ technology: 1 });
    expect(settle(world, { technology: 100, economy: 100 }).impacts[0]?.status).toBe("limited");
    expect(settle(world, { technology: 100, economy: 100 }).consequences).toEqual([]);
    expect(play(8, study).history).toContainEqual(
      expect.objectContaining({
        kind: "impact",
        impact: expect.objectContaining({ changes: { technology: 4, economy: 2 } }),
      }),
    );
  });
  it("can reverse the sign of aid, taxation or investment and lose a forest project", () => {
    const aid = play(6, { 2: "share" }).world;
    expect(settle(aid, { stability: 55 }, { food: 0 }).impacts[0]?.changes.stability).toBe(-4);
    expect(settle(aid, { stability: 55 }, { food: 999 }).impacts[0]?.changes.stability).toBe(5);
    const permit = { ...study, 5: "permit" };
    const levy = play(9, permit).world;
    expect(settle(levy, { happiness: 55 }, { treasury: 0 }).impacts[0]?.changes.happiness).toBe(-6);
    expect(settle(levy, { happiness: 55 }, { treasury: 999 }).impacts[0]?.changes.happiness).toBe(
      2,
    );
    const market = play(11, { ...study, 5: "invest" }).world;
    expect(settle(market, { happiness: 44, economy: 45 }).impacts[0]?.changes.economy).toBe(-3);
    expect(
      settle(market, { happiness: 45, economy: 45, environment: 49 }).impacts[0]?.changes,
    ).toEqual({ economy: 5, environment: -7 });
    expect(settle(play(14, academy).world, { environment: 29 }).impacts[0]?.status).toBe(
      "cancelled",
    );
  });
  it.each([
    [7, { 2: "share" }, "cooperative"],
    [15, study, "workshop"],
    [15, academy, "watershed"],
  ] as const)(
    "gates a real offer at year %i by its source and consumes it on choice or expiry",
    (tick, choices, id) => {
      const { world } = play(tick, choices);
      const offer = getPendingEvent(world);
      if (!offer?.cause) throw new Error("missing cause");
      expect(offer.definitionId).toBe(id);
      expect(offer.choices.length).toBeGreaterThanOrEqual(2);
      expect(play(tick).world.pendingEvent).not.toBe(id);
      expect(step(world).consequences).not.toContainEqual(offer.cause);
      for (const choice of offer.choices) {
        const result = executeCommand(world, {
          version: 1,
          expectedRevision: world.revision,
          type: "CHOOSE",
          eventId: offer.eventId,
          choiceId: choice.id,
        });
        if (!result.ok) throw new Error(result.error);
        expect(result.world.consequences).not.toContainEqual(offer.cause);
        expect(result.resolution?.scheduled).toEqual(choice.scheduled);
      }
    },
  );
  it("expires unoffered causes after 12 draws and rejects bad queue inputs atomically", () => {
    const { world } = play(8, study);
    const item = world.consequences[0];
    if (!item) throw new Error("missing project");
    expect(causeFor(play(7, study).world, "workshop")).toBeUndefined();
    expect(settle({ ...world, tick: 18 }, {}).consequences).toEqual([item]);
    expect(settle({ ...world, tick: 19 }, {}).consequences).toEqual([]);
    for (const consequences of [
      [item, item],
      [{ ...item, dueTick: 100 }],
      [{ ...item, choiceId: "share" }],
    ]) {
      const input = { ...world, consequences };
      expect(validConsequences(input)).toBe(false);
      expect(() => step(input)).toThrow("INVALID_WORLD");
    }
    const pending = play(5, study);
    const before = encodeSave(pending);
    expect(record(pending, { type: "CHOOSE", eventId: "0-5-market", choiceId: "fake" })).toBeNull();
    expect(encodeSave(pending)).toBe(before);
  });
});

describe("causal history", () => {
  it("attributes a promotion only if a delayed gain helped cross its gate", () => {
    const game = play(7, study);
    function advance(technology: number) {
      const world = {
        ...game.world,
        stats: { ...game.world.stats, technology },
        resources: { ...game.world.resources, population: 120, food: 230, treasury: 90 },
      };
      return record({ ...game, world }, { type: "ADVANCE" })?.entries.find(
        (entry) => entry.kind === "age",
      );
    }
    expect(advance(14)).toMatchObject({ to: "agricultural", causeIds: [first] });
    expect(advance(20)).toMatchObject({ to: "agricultural" });
    expect(advance(20)).not.toHaveProperty("causeIds");
  });
  it("traces a second generation after replay and rejects changed evidence", () => {
    const game = play(21, { ...study, 15: "training" });
    const text = encodeSave(game);
    const restored = decodeSave(text);
    if (!restored.ok) throw new Error(restored.error);
    const graph = causeGraph(restored.timeline.history);
    const path = causePath(graph, "0-15-workshop/training/research");
    expect(path.map((n) => n.impact?.tick)).toEqual([8, 21]);
    expect(path[0]?.followUp?.outcome).toBe(path[1]?.decision.choice);
    expect(path[0]?.children).toEqual([path[1]?.source.id]);
    for (const field of ['"causeId":', '"reason":', '"dueTick":']) {
      const changed = text.replace(field, '"tampered":');
      expect(decodeSave(changed).ok).toBe(false);
    }
  });
  it("keeps pending work and its source isolated across rewind, fork and archive", () => {
    const main = root(play(15, study));
    const child = fork(main, "0-5-market");
    if (!child) throw new Error("missing fork");
    const before = rewind(main.history, "0-5-market");
    expect(before?.world).toEqual(child.world);
    expect(before?.world.consequences[0]).not.toBe(child.world.consequences[0]);
    expect(play(15, {}, child)).toEqual(play(15, study));
    const other = fork(main, "0-2-harvest");
    if (!other) throw new Error("missing harvest");
    expect(causeGraph(other.history).size).toBe(0);
    const branch = { ...other, ...play(15, { 2: "share" }) };
    expect(diff(main, branch).history.map((row) => row.tick)).toEqual(
      expect.arrayContaining([7, 8, 15]),
    );
    expect(decodeSave(encodeSave(branch))).toEqual({ ok: true, timeline: branch });
    expect(getPendingEvent(main.world)?.cause?.id).toBe(first);
  });
  it("imports previous single and branched saves without applying new rules retroactively", () => {
    const game = play(5, study);
    const split = fork(root(game), "0-5-market");
    if (!split) throw new Error("missing fork");
    function oldSave(t: Timeline) {
      return JSON.stringify(JSON.parse(encodeSave(t)), (key, value: unknown) => {
        if (key === "buildings" || key === "work" || key === "scheduled" || key === "consequences")
          return undefined;
        return key === "schemaVersion" ? 3 : key === "rulesVersion" ? 4 : value;
      });
    }
    for (const source of [game, split]) {
      const result = decodeSave(oldSave(source));
      if (!result.ok) throw new Error(result.error);
      expect(result.timeline.decision?.resolution.legacy).toBe(true);
      expect(result.timeline.world.consequences).toEqual([]);
      expect(decodeSave(encodeSave(result.timeline))).toEqual(result);
      expect(causeGraph(play(9, {}, result.timeline).history).size).toBe(0);
      const next = record(result.timeline, {
        type: "CHOOSE",
        eventId: "0-5-market",
        choiceId: "academy",
      });
      expect(next?.world.consequences).toHaveLength(2);
    }
  });
});
