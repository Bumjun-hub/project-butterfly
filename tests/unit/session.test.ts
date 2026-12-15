import { describe, expect, it } from "vitest";
import { createWorld, step, encodeSave, decodeSave } from "@/engine";
import { createSession, SPEEDS } from "@/features/world/session";

describe("browser game session", () => {
  it("settles once after twelve months and restores a partial year", () => {
    const { getState } = createSession();
    const game = getState();
    for (let i = 0; i < 11; i++) game.advance();
    expect(getState().month).toBe(11);
    expect(getState().world).toBe(game.world);
    const saved = encodeSave(getState());
    for (const month of [-1, 12, 3.25, "9", null]) {
      expect(decodeSave(JSON.stringify({ ...JSON.parse(saved), month })).ok).toBe(false);
    }
    game.advance();
    expect(getState().world).toEqual(step(game.world));
    expect(getState().month).toBe(0);
    expect(game.load(saved)).toBeNull();
    expect(getState().month).toBe(11);
    game.advance("month");
    expect(getState().world).toEqual(step(game.world));
  });
  it("skips a December offer at the annual boundary without a second settlement", () => {
    const { getState } = createSession();
    const game = getState();
    game.configure("나래", "0");
    game.advance("next");
    const before = getState().world;
    game.open(null);
    game.setStop(false);
    game.toggle();
    for (let m = 0; m < 11; m++) game.tick(before, m);
    game.open("event");
    game.advance("skip");
    expect(getState().month).toBe(0);
    expect(getState().world).toEqual(step(before));
    expect(getState().history.filter((e) => e.kind === "skip")).toHaveLength(1);
    expect(game.load(encodeSave(getState()))).toBeNull();
    expect(getState().world).toEqual(step(before));
  });
  it("keeps branch calendars separate across checkout, saves and rewinds", () => {
    const { getState } = createSession();
    const game = getState();
    game.configure("나래", "0");
    game.advance("next");
    game.choose(getState().world, "0-2-harvest", "study");
    game.open(null);
    game.advance("month");
    game.fork("0-2-harvest");
    expect(getState().month).toBe(0);
    game.choose(getState().world, "0-2-harvest", "share");
    game.open(null);
    for (let i = 0; i < 4; i++) game.advance("month");
    expect(game.load(encodeSave(getState()))).toBeNull();
    expect(getState().month).toBe(4);
    game.checkout(0);
    expect(getState().month).toBe(1);
    game.restore("0-2-harvest");
    expect(getState().month).toBe(0);
    game.checkout(1);
    expect(getState().month).toBe(4);
  });
  it("replays the same decisions at every speed with twelve monthly pulses per year", () => {
    const outcomes = SPEEDS.map((speed) => {
      const { getState } = createSession();
      const game = getState();
      game.configure("첫 정착지", "0");
      game.setSpeed(speed);
      game.toggle();
      for (let i = 0; i < 120; i++) game.tick(getState().world, getState().month);
      expect(getState()).toMatchObject({
        panel: "event",
        running: false,
        world: { tick: 2, pendingEvent: "harvest" },
      });
      game.choose(getState().world, "0-2-harvest", "study");
      expect(getState()).toMatchObject({ running: true, panel: null, speed, month: 0 });
      for (let i = 0; i < 36; i++) game.tick(getState().world, getState().month);
      expect(getState()).toMatchObject({ running: false, panel: "event", world: { tick: 5 } });
      game.choose(getState().world, "0-5-market", "academy");
      game.setStop(false);
      for (let i = 0; i < 995 * 12; i++) game.tick(getState().world, getState().month);
      expect(getState().world.tick).toBe(1000);
      return getState().world;
    });
    for (const outcome of outcomes) expect(outcome).toStrictEqual(outcomes[0]);
  });
  it("rejects stale pulses after pausing and replacing the world and isolates sessions", () => {
    const a = createSession(),
      b = createSession();
    const initial = a.getState();
    initial.toggle();
    initial.pause();
    initial.tick(initial.world, 0);
    expect(a.getState().month).toBe(0);
    expect(a.getState().world).toBe(initial.world);
    initial.configure("첫 정착지", "0");
    initial.toggle();
    initial.tick(initial.world, 0);
    expect(a.getState().month).toBe(0);
    expect(a.getState().world).toEqual(createWorld(0));
    const before = a.getState().world;
    initial.tick(before, 0);
    initial.tick(before, 0);
    expect(a.getState().month).toBe(1);
    for (let month = 1; month < 12; month++) initial.tick(before, month);
    expect(a.getState().world).toEqual(step(before));
    expect(b.getState().world).toEqual(createWorld(12345));
  });
  it("preserves the active world on invalid input, resets reports on successful creation", () => {
    const { getState } = createSession();
    const game = getState();
    game.advance("next");
    const before = getState().world;
    game.open("create");
    for (const [name, seed] of [
      ["a", "-1"],
      ["a", "1e2"],
      ["a", "4294967296"],
      [" ", "0"],
      ["봄".repeat(41), "0"],
    ] as const) {
      game.configure(name, seed);
      expect(getState().error).toBeTruthy();
      expect(getState().world).toBe(before);
    }
    game.configure("첫 정착지", "4294967295");
    expect(getState()).toMatchObject({
      world: createWorld(4294967295),
      panel: null,
      year: null,
      decision: null,
      error: null,
    });
  });
  it("keeps a dismissed event pending and ignores duplicate or outdated decisions", () => {
    const { getState } = createSession();
    const game = getState();
    game.configure("첫 정착지", "0");
    game.advance("next");
    const first = getState().world;
    game.open(null);
    game.advance("year");
    expect(getState().world).toBe(first);
    game.choose(first, "0-2-harvest", "invalid");
    expect(getState().world).toBe(first);
    expect(getState()).toMatchObject({ running: false, panel: "event" });
    game.choose(first, "0-2-harvest", "study");
    const resolved = getState().world;
    expect(getState()).toMatchObject({ running: true, panel: null, error: null });
    game.tick(first, 0);
    expect(getState().month).toBe(0);
    game.tick(resolved, 0);
    expect(getState().month).toBe(1);
    game.choose(first, "0-2-harvest", "study");
    expect(getState().world).toBe(resolved);
    expect(resolved.resources.treasury).toBe(45);
    game.open("result");
    expect(getState()).toMatchObject({ running: false, panel: "result" });
    game.open(null);
    game.advance("next");
    const second = getState().world;
    game.choose(first, "0-2-harvest", "study");
    expect(getState().world).toBe(second);
    game.advance("skip");
    expect(getState().world).toMatchObject({
      ...second,
      pendingEvent: null,
      revision: second.revision + 1,
    });
    expect(getState().month).toBe(1);
    expect(game.load(encodeSave(getState()))).toBeNull();
    expect(getState().world.pendingEvent).toBeNull();
    expect(getState().month).toBe(1);
    game.advance();
    expect(getState().month).toBe(2);
    expect(getState().world.tick).toBe(second.tick);
  });
});
