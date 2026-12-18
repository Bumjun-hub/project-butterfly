import { describe, expect, it } from "vitest";
import { beginning, decodeSave, encodeSave, rewind } from "@/engine";
import { createSession } from "@/features/world/session";

function harvest() {
  const { getState } = createSession();
  const game = getState();
  game.configure("나래", "0");
  game.advance("year");
  const first = getState().world;
  game.advance("next");
  return { game, getState, first };
}

function market() {
  const state = harvest();
  const { game, getState } = state;
  game.choose(getState().world, "0-2-harvest", "study");
  game.open(null);
  game.advance("next");
  return state;
}

function runYears(session: ReturnType<typeof createSession>, years: number) {
  const game = session.getState();
  game.open(null);
  game.setStop(false);
  game.toggle();
  for (let i = 0; i < years * 12; i++)
    game.tick(session.getState().world, session.getState().month);
  game.pause();
}

describe("chronicle and event snapshots", () => {
  it("captures closing balances before consuming the event draw or setting the cooldown", () => {
    const { getState, first } = harvest();
    const { history, world, year } = getState();
    const entry = history.at(-1);
    if (entry?.kind !== "event") throw new Error("missing harvest");
    const snapshot = entry.snapshot;
    expect(snapshot.year).toStrictEqual(year);
    expect(snapshot.year).not.toBe(year);
    expect(snapshot.world).toStrictEqual({
      ...world,
      eventRngState: first.eventRngState,
      pendingEvent: null,
      lastEventTicks: {},
    });
    expect(world.lastEventTicks).toEqual({ harvest: 2 });
    expect(snapshot.world.resources).not.toBe(world.resources);
    expect(snapshot.world.stats).not.toBe(world.stats);
    expect(rewind(history, "absent")).toBeNull();
  });

  it("reopens the same offer, preserving earlier decisions and dropping subsequent history", () => {
    const { game, getState } = market();
    const pending = getState();
    game.choose(pending.world, "0-5-market", "academy");
    const chosen = encodeSave(getState());
    const future = getState().history;
    game.restore("0-5-market");
    const restored = getState();
    expect(restored.panel).toBe("event");
    expect(encodeSave(restored)).toBe(encodeSave(pending));
    expect(restored.decision?.resolution.choiceId).toBe("study");
    expect(restored.world.effects).toEqual({ innovation: 7 });
    expect(restored.history.at(-1)).not.toBe(pending.history.at(-1));
    const entry = restored.history.at(-1);
    if (entry?.kind !== "event") throw new Error("missing market");
    for (const key of ["effects", "traits", "lastEventTicks", "resources", "stats"] as const) {
      expect(restored.world[key]).not.toBe(entry.snapshot.world[key]);
      expect(restored.world[key]).not.toBe(pending.world[key]);
    }
    game.choose(restored.world, "0-5-market", "academy");
    expect(encodeSave(getState())).toBe(chosen);
    game.restore("0-2-harvest");
    expect(getState().decision).toBeNull();
    game.choose(getState().world, "0-2-harvest", "share");
    expect(getState().world.traits).not.toContain("scholars");
    expect(getState().history).toHaveLength(4);
    expect(future.at(-1)).toMatchObject({
      kind: "choice",
      decision: { resolution: { choiceId: "academy" } },
    });
    expect(decodeSave(encodeSave(getState())).ok).toBe(true);
  });

  it("records expired offers, effect expiry and age transitions during unattended time", () => {
    const { game, getState } = market();
    game.advance("skip");
    expect(getState().month).toBe(1);
    game.advance("year");
    game.advance("year");
    expect(getState().history).toContainEqual(
      expect.objectContaining({ kind: "skip", tick: 5, eventId: "0-5-market" }),
    );
    expect(getState().history).toContainEqual(
      expect.objectContaining({ kind: "effect", effect: "innovation", started: false, tick: 7 }),
    );
    const session = createSession();
    runYears(session, 1000);
    expect(session.getState().history.some((entry) => entry.kind === "age")).toBe(true);
    const decoded = decodeSave(encodeSave(session.getState()));
    if (!decoded.ok) throw new Error(decoded.error);
    expect(decoded.timeline.history).toStrictEqual(session.getState().history);
  });
});

describe("versioned save replay", () => {
  it("preserves v6 gaps and uses the new timing after a rewind", () => {
    const session = createSession();
    session.setState((state) => ({ world: { ...state.world, legacyEventsThrough: 10 } }));
    runYears(session, 10);
    const old = JSON.stringify(JSON.parse(encodeSave(session.getState())), (key, value: unknown) =>
      key === "legacyEventsThrough" ? undefined : key === "rulesVersion" ? 6 : value,
    );
    const result = decodeSave(old);
    if (!result.ok) throw Error(result.error);
    const { timeline } = result;
    expect(timeline.world.pendingEvent).toBeNull();
    expect(timeline.world.legacyEventsThrough).toBe(10);
    const text = encodeSave(timeline);
    expect(decodeSave(text)).toEqual(result);
    expect(
      decodeSave(text.replace('"legacyEventsThrough":10', '"legacyEventsThrough":11')).ok,
    ).toBe(false);
    const event = timeline.history.find((e) => e.kind === "event");
    if (event?.kind !== "event") throw Error("missing event");
    const restored = rewind(timeline.history, event.eventId);
    if (!restored) throw Error("failed rewind");
    expect(restored.world.legacyEventsThrough).toBe(6);
    session.setState(restored);
    runYears(session, 4);
    expect(session.getState().world.pendingEvent).not.toBeNull();
    expect(decodeSave(encodeSave(session.getState())).ok).toBe(true);
  });

  it("round trips the initial world and accepts reordered object keys", () => {
    const timeline = beginning(0xffffffff);
    const text = JSON.stringify(
      Object.fromEntries(Object.entries(JSON.parse(encodeSave(timeline))).reverse()),
    );
    expect(decodeSave(text)).toStrictEqual({ ok: true, timeline });
  });
  it("replays renamed pending offers and produces identical subsequent years", () => {
    const original = createSession();
    const game = original.getState();
    game.configure("나래", "0");
    game.advance("next");
    game.configure("새 나래");
    game.advance("next");
    game.choose(original.getState().world, "0-2-harvest", "study");
    game.open(null);
    game.advance("next");
    const text = encodeSave(original.getState());
    const copy = createSession();
    const old = copy.getState();
    old.toggle();
    expect(old.load(text)).toBeNull();
    old.tick(old.world, old.month);
    expect(copy.getState()).toMatchObject({
      panel: "event",
      running: false,
      world: { name: "새 나래", pendingEvent: "market" },
    });
    expect(encodeSave(copy.getState())).toBe(text);
    for (const session of [original, copy]) {
      const state = session.getState();
      state.choose(state.world, "0-5-market", "academy");
      runYears(session, 995);
    }
    expect(copy.getState().world.tick).toBe(1000);
    expect(encodeSave(original.getState())).toBe(encodeSave(copy.getState()));
  });
  it("rejects malformed, incompatible or forged data without changing the live session", () => {
    const { game, getState } = market();
    const current = getState();
    const text = encodeSave(current);
    const data = JSON.parse(text);
    const corrupt = [
      "{",
      "null",
      "[]",
      JSON.stringify({ ...data, version: 2 }),
      JSON.stringify({ ...data, timelineId: "other" }),
      JSON.stringify({ ...data, history: data.history.slice(0, -1) }),
      ...[
        { rulesVersion: 99 },
        { schemaVersion: 1 },
        { seed: -1 },
        { tick: 1.5 },
        { revision: 200001 },
        { pendingEvent: null },
        { effects: {} },
        { rngState: 0 },
        { lastEventTicks: {} },
        { extra: 1 },
      ].map((fields) => JSON.stringify({ ...data, world: { ...data.world, ...fields } })),
    ];
    data.history[2].snapshot.world.resources.food++;
    corrupt.push(JSON.stringify(data));
    data.history[2].snapshot.world.resources.food--;
    data.history[3].decision.resolution.choiceId = "bogus";
    corrupt.push(JSON.stringify(data));
    for (const input of corrupt) {
      expect(game.load(input)).toEqual(expect.any(String));
      expect(getState()).toBe(current);
    }
  });
});
