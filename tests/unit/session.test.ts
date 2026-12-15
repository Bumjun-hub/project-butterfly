import { describe, expect, it } from "vitest";
import { createWorld, step } from "@/engine";
import { createSession, SPEEDS } from "@/features/world/session";

describe("browser game session", () => {
  it("replays the same decisions at every speed with exactly one year per clock pulse", () => {
    const outcomes = SPEEDS.map((speed) => {
      const { getState } = createSession();
      const game = getState();
      game.configure("첫 정착지", "0");
      game.setSpeed(speed);
      game.toggle();
      for (let i = 0; i < 10; i++) game.tick(getState().world);
      expect(getState()).toMatchObject({
        panel: "event",
        running: false,
        world: { tick: 2, pendingEvent: "harvest" },
      });
      game.choose(getState().world, "0-2-harvest", "study");
      game.open(null);
      game.toggle();
      for (let i = 0; i < 3; i++) game.tick(getState().world);
      expect(getState().world.tick).toBe(5);
      game.choose(getState().world, "0-5-market", "academy");
      game.open(null);
      game.setStop(false);
      game.toggle();
      for (let i = 0; i < 995; i++) game.tick(getState().world);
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
    initial.tick(initial.world);
    expect(a.getState().world).toBe(initial.world);
    initial.configure("첫 정착지", "0");
    initial.toggle();
    initial.tick(initial.world);
    expect(a.getState().world).toEqual(createWorld(0));
    const before = a.getState().world;
    initial.tick(before);
    initial.tick(before);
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
    game.choose(first, "0-2-harvest", "study");
    const resolved = getState().world;
    game.choose(first, "0-2-harvest", "study");
    expect(getState().world).toBe(resolved);
    expect(resolved.resources.treasury).toBe(45);
    game.open(null);
    game.advance("next");
    const second = getState().world;
    game.choose(first, "0-2-harvest", "study");
    expect(getState().world).toBe(second);
    game.advance("skip");
    expect(getState().world).toEqual(step(second));
  });
});
