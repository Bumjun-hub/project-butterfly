import { describe, expect, it } from "vitest";
import {
  branches,
  checkout,
  decodeSave,
  diff,
  encodeSave,
  fork,
  restoreBranch,
  type Multiverse,
} from "@/engine";
import { createSession } from "@/features/world/session";

const harvest = "0-2-harvest",
  market = "0-5-market";
function setup() {
  const { getState } = createSession();
  const game = getState();
  game.configure("나래", "0");
  game.advance("next");
  const pending = getState();
  game.choose(pending.world, harvest, "study");
  game.open(null);
  return { game, getState, pending };
}

function line(state: Multiverse, id: number) {
  const result = branches(state)[id];
  if (!result) throw new Error("missing branch");
  return result;
}

function references(value: unknown, seen = new Set<object>()) {
  if (typeof value === "object" && value !== null && !seen.has(value)) {
    seen.add(value);
    for (const child of Object.values(value)) references(child, seen);
  }
  return seen;
}

describe("parallel histories", () => {
  it("copies the precise pending offer with no shared nested objects and keeps both futures playable", () => {
    const { game, getState, pending } = setup();
    const original = line(getState(), 0);
    game.fork(harvest);
    const child = getState();
    expect(child).toMatchObject({
      id: 1,
      panel: "event",
      running: false,
      forkPoint: { parentId: 0, eventId: harvest, tick: 2 },
    });
    expect(child.world).toStrictEqual(pending.world);
    expect(child.history).toStrictEqual(pending.history);
    const originalRefs = references(original);
    for (const obj of references(line(child, 1))) expect(originalRefs.has(obj)).toBe(false);
    game.choose(child.world, harvest, "share");
    game.configure("갈림길");
    game.advance("year");
    const changed = line(getState(), 1);
    expect(changed.world.tick).toBe(3);
    expect(line(getState(), 0)).toStrictEqual(original);
    game.checkout(0);
    expect(line(getState(), 0)).toStrictEqual(original);
    game.advance("next");
    expect(getState().world.pendingEvent).toBe("market");
    game.choose(getState().world, market, "academy");
    expect(line(getState(), 1)).toStrictEqual(changed);
    game.checkout(1);
    expect(line(getState(), 1)).toStrictEqual(changed);
  });

  it("identifies the earliest different decision and reports current minus comparison deltas", () => {
    const { game, getState } = setup();
    game.fork(harvest);
    game.choose(getState().world, harvest, "share");
    const state = getState(),
      parent = line(state, 0);
    const comparison = diff(state, parent);
    expect(comparison.history).toMatchObject([
      { tick: 2, current: [{ choiceId: "share" }], other: [{ choiceId: "study" }] },
    ]);
    expect(comparison.stats).toHaveLength(6);
    expect(comparison.resources).toHaveLength(4);
    expect(comparison.stats.find((v) => v.id === "technology")?.delta).toBe(-3);
    expect(diff(parent, state).stats.find((v) => v.id === "technology")?.delta).toBe(3);
    expect(comparison.resources.find((v) => v.id === "treasury")?.delta).toBe(8);
    expect(comparison.traits.other).toEqual(["scholars"]);
    expect(comparison.traits.current).toHaveLength(1);
    expect(comparison.traits.common).toEqual([]);
  });

  it("reproduces the same choices and subsequent 1,000 years in separate worlds", () => {
    const { game, getState } = setup();
    game.fork(harvest);
    game.choose(getState().world, harvest, "study");
    game.open(null);
    game.setStop(false);
    for (const id of [1, 0]) {
      if (getState().id !== id) game.checkout(id);
      game.toggle();
      for (let i = 2 * 12; i < 1000 * 12; i++) game.tick(getState().world, getState().month);
      game.pause();
    }
    const state = getState(),
      other = line(state, 1);
    expect(state.world.tick).toBe(1000);
    expect(state.world).toStrictEqual(other.world);
    expect(state.history).toStrictEqual(other.history);
    expect(diff(state, other).history).toEqual([]);
    expect(diff(state, other).traits.common).toEqual(["scholars"]);
    expect(decodeSave(encodeSave(state)).ok).toBe(true);
  });

  it("supports descendants and inherited forks while protecting the recorded ancestry", () => {
    const { game, getState } = setup();
    game.fork(harvest);
    game.choose(getState().world, harvest, "study");
    game.open(null);
    game.advance("next");
    game.advance("skip");
    game.fork(market);
    const child = getState();
    expect(child.forkPoint).toMatchObject({ parentId: 1, tick: 5 });
    expect(child.world.effects).toEqual({ innovation: 7 });
    expect(diff(child, line(child, 1)).history[0]).toMatchObject({
      tick: 5,
      current: [{ outcome: "결정 대기 중" }],
      other: [{ outcome: "개입하지 않음" }],
    });
    expect(restoreBranch(child, harvest)).toBeNull();
    game.fork(harvest);
    // Branch 1 begins exactly at the harvest, so it owns that point for its descendants.
    expect(getState().forkPoint).toMatchObject({ parentId: 1, tick: 2 });
    game.checkout(1);
    expect(restoreBranch(getState(), harvest)).toBeNull();
    game.restore(market);
    expect(getState().world.pendingEvent).toBe("market");
    expect(decodeSave(encodeSave(getState())).ok).toBe(true);
  });

  it("forks from the root for an event before the first split and leaves pending offers independent", () => {
    const { game, getState } = setup();
    game.advance("next");
    game.fork(market);
    const parent = line(getState(), 0);
    const child = line(getState(), 1);
    expect(child.world).toStrictEqual(parent.world);
    expect(child.decision).not.toBe(parent.decision);
    const refs = references(parent);
    for (const obj of references(child)) expect(refs.has(obj)).toBe(false);
    game.fork(harvest);
    expect(getState().forkPoint).toMatchObject({ parentId: 0, tick: 2 });
    game.choose(getState().world, harvest, "share");
    expect(line(getState(), 0)).toStrictEqual(parent);
    expect(line(getState(), 1)).toStrictEqual(child);
    expect(decodeSave(encodeSave(getState())).ok).toBe(true);
  });

  it("pauses on checkout and invalidates old timers and event clicks even after switching back", () => {
    const { game, getState } = setup();
    const old = getState();
    expect(fork(old, "unknown")).toBeNull();
    expect(checkout(old, 0)).toBeNull();
    expect(checkout(old, 999)).toBeNull();
    game.toggle();
    game.fork(harvest);
    const pending = getState();
    game.checkout(0);
    expect(getState().running).toBe(false);
    game.toggle();
    game.tick(old.world, old.month);
    expect(getState().world.tick).toBe(2);
    game.checkout(1);
    game.choose(pending.world, harvest, "share");
    expect(getState().world.pendingEvent).toBe("harvest");
    expect(getState().panel).toBe("event");
  });

  it("round trips the active ID and pending decisions, and clears other branches on a legacy load or new world", () => {
    const { game, getState } = setup();
    const legacy = encodeSave(getState());
    expect(JSON.parse(legacy).version).toBe(1);
    game.advance("next");
    game.fork(market);
    const text = encodeSave(getState());
    expect(JSON.parse(text).version).toBe(2);
    const second = createSession();
    const actions = second.getState();
    expect(actions.load(text)).toBeNull();
    expect(second.getState()).toMatchObject({ id: 1, panel: "event", running: false });
    expect(encodeSave(second.getState())).toBe(text);
    actions.checkout(0);
    expect(second.getState().world).toStrictEqual(line(getState(), 0).world);
    expect(actions.load(legacy)).toBeNull();
    expect(second.getState()).toMatchObject({ id: 0, forkPoint: null, others: [] });
    game.configure("새 시작", "3");
    expect(getState()).toMatchObject({ id: 0, forkPoint: null, others: [], world: { seed: 3 } });
  });

  it("rejects cycles, fabricated fork points, duplicate IDs, unrelated prefixes and invalid inactive branches atomically", () => {
    const { game, getState } = setup();
    game.advance("next");
    game.fork(market);
    const state = getState(),
      data = JSON.parse(encodeSave(state));
    const [parent, child] = data.branches;
    const unrelated = setup();
    unrelated.game.configure("다른 이름");
    unrelated.game.advance("next");
    const other = JSON.parse(encodeSave(unrelated.getState()));
    const corrupt = [
      { ...data, activeId: 8 },
      { ...data, branches: [parent, { ...child, id: 0 }] },
      { ...data, branches: [parent, { ...child, forkPoint: null }] },
      ...[{ parentId: 1 }, { parentId: 7 }, { tick: 4 }, { eventId: "missing" }].map((fields) => ({
        ...data,
        branches: [parent, { ...child, forkPoint: { ...child.forkPoint, ...fields } }],
      })),
      { ...data, branches: [{ ...parent, world: { ...parent.world, eventRngState: 0 } }, child] },
      { ...data, branches: [{ ...parent, world: other.world, history: other.history }, child] },
      {
        ...data,
        branches: [parent, { ...child, world: { ...child.world, tick: 100000, revision: 100002 } }],
      },
    ];
    for (const input of corrupt) {
      expect(game.load(JSON.stringify(input))).toEqual(expect.any(String));
      expect(getState()).toBe(state);
    }
  });
});
