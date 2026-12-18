import { describe, expect, it } from "vitest";
import {
  COMMAND_VERSION,
  createWorld,
  executeCommand,
  MAX_TICKS_PER_COMMAND,
  step,
  type WorldCommand,
  type WorldState,
} from "@/engine";
import { draw } from "@/engine/random";

function run(world: WorldState, command: WorldCommand): WorldState {
  const result = executeCommand(world, command);
  if (!result.ok) throw new Error(result.error);
  return result.world;
}

function advance(world: WorldState, ticks: number): WorldState {
  return run(world, {
    type: "ADVANCE",
    version: COMMAND_VERSION,
    expectedRevision: world.revision,
    ticks,
  });
}

describe("world creation", () => {
  it("pins the v1 random sequence including zero and uint32 wraparound", () => {
    let state = 0;
    const outputs = [];
    for (let i = 0; i < 4; i++) {
      const sample = draw(state);
      outputs.push(sample.value * 2 ** 32);
      state = sample.state;
    }
    expect(outputs).toEqual([1144304738, 1416247, 958946056, 627933444]);
    expect(state).toBe(3031295956);
  });

  it("uses the seed for initial conditions and never shares settlement data", () => {
    const first = createWorld(0);
    const second = createWorld(0);
    expect(second).toStrictEqual(first);
    expect(second.stats).not.toBe(first.stats);
    expect(second.resources).not.toBe(first.resources);
    expect(first).toMatchObject({
      schemaVersion: 5,
      rulesVersion: 7,
      buildings: [],
      consequences: [],
      seed: 0,
      tick: 0,
      revision: 0,
      age: "settlement",
      weather: "rain",
      resources: { food: 130 },
    });
    expect(createWorld(12345).resources.food).toBe(160);
    expect(createWorld(0xffff_ffff).seed).toBe(0xffff_ffff);
  });

  it.each([-1, 2 ** 32, 1.5, NaN, Infinity])("rejects invalid seed %s", (seed) => {
    expect(() => createWorld(seed)).toThrow(RangeError);
  });
});

describe("fixed ticks and replay", () => {
  it("matches 100 autonomous ticks, one command, ten batches and uneven batches", () => {
    const start = createWorld(12345);
    let single = start;
    for (let i = 0; i < 100; i++) single = step(single);
    expect(single).toMatchObject({
      tick: 100,
      revision: 100,
      rngState: 2136131543,
      weather: "clear",
    });
    expect(advance(start, 100)).toStrictEqual(single);
    expect(Array<number>(10).fill(10).reduce(advance, start)).toStrictEqual(single);
    expect([1, 73, 2, 24].reduce(advance, start)).toStrictEqual(single);
  });

  it("replays the same serialized commands from scratch and from a mid-run copy", () => {
    const commands: WorldCommand[] = [
      { version: 1, type: "ADVANCE", ticks: 9, expectedRevision: 0 },
      { version: 1, type: "RENAME_WORLD", name: "  나래  ", expectedRevision: 9 },
      { version: 1, type: "ADVANCE", ticks: 31, expectedRevision: 10 },
    ];
    const final = commands.reduce(run, createWorld(1));
    const replay: WorldCommand[] = JSON.parse(JSON.stringify(commands));
    expect(replay.reduce(run, createWorld(1))).toStrictEqual(final);
    const middle: WorldState = JSON.parse(JSON.stringify(advance(createWorld(1), 9)));
    expect(replay.slice(1).reduce(run, middle)).toStrictEqual(final);
    expect(final).toStrictEqual({ ...advance(createWorld(1), 40), name: "나래", revision: 41 });
  });

  it("continues from the current RNG state, even when the original seed is unchanged", () => {
    const world = createWorld(1);
    expect(step(world).weather).toBe("clear");
    expect(step({ ...world, rngState: 0 })).toMatchObject({
      weather: "rain",
      rngState: 1831565813,
    });
  });

  it("advances independent worlds without mutating or aliasing their inputs", () => {
    const world = createWorld(42);
    Object.freeze(world.stats);
    Object.freeze(world.resources);
    Object.freeze(world);
    const left = step(world);
    advance(createWorld(3), 101);
    const right = step(world);
    expect(left).toStrictEqual(right);
    expect(left.stats).not.toBe(right.stats);
    expect(left.resources).not.toBe(world.resources);
    expect(world).toStrictEqual(createWorld(42));
  });

  it("maintains valid state across 100,000 ticks for boundary seeds", () => {
    for (const seed of [0, 12345, 0xffff_ffff]) {
      const start = createWorld(seed);
      let world = start;
      for (let i = 0; i < 10; i++) {
        world = advance(world, 10_000);
        expect(world.resources.population).toBeGreaterThan(0);
        expect(world.resources.population).toBeLessThanOrEqual(450);
        expect(world.resources.food).toBeLessThanOrEqual(900);
        expect(world.resources.treasury).toBeLessThanOrEqual(1000);
        expect(world.resources.territory).toBe(start.resources.territory);
        expect(Object.values(world.stats).every((n) => n >= 0 && n <= 100)).toBe(true);
        expect(Object.values(world.resources).every((n) => Number.isSafeInteger(n) && n >= 0)).toBe(
          true,
        );
      }
      expect(world.tick).toBe(100_000);
      expect(world.rngState >>> 0).toBe(world.rngState);
      expect(world.age).toBe("urban");
    }
  });
});

describe("command rejection", () => {
  const command = { version: 1, expectedRevision: 0, type: "ADVANCE", ticks: 1 } as const;

  it("rejects a duplicate or out-of-order command even at an unchanged tick", () => {
    const rename = { ...command, type: "RENAME_WORLD", name: "새벽" } as const;
    const changed = run(createWorld(7), rename);
    expect(changed.tick).toBe(0);
    for (const input of [rename, command, { ...command, expectedRevision: 2 }]) {
      expect(executeCommand(changed, input)).toEqual({ ok: false, error: "STALE_REVISION" });
    }
  });

  it.each([0, -1, 1.5, Infinity, NaN, MAX_TICKS_PER_COMMAND + 1])(
    "rejects %s ticks without consuming randomness",
    (ticks) => {
      const world = createWorld(7);
      expect(executeCommand(world, { ...command, ticks })).toEqual({
        ok: false,
        error: "INVALID_TICKS",
      });
      expect(world).toStrictEqual(createWorld(7));
    },
  );

  it("rejects unsupported or malformed input across the serialization boundary", () => {
    const world = createWorld(0);
    const invalid: [unknown, string][] = [
      [null, "INVALID_COMMAND"],
      [{ ...command, type: "UNKNOWN" }, "INVALID_COMMAND"],
      [{ ...command, version: 2 }, "UNSUPPORTED_VERSION"],
      [{ ...command, expectedRevision: -1 }, "INVALID_COMMAND"],
      [{ ...command, ticks: "1" }, "INVALID_TICKS"],
    ];
    for (const [input, error] of invalid) {
      expect(executeCommand(world, input as WorldCommand)).toEqual({ ok: false, error });
    }
    expect(world).toStrictEqual(createWorld(0));
  });

  it.each(["  ", "첫 정착지", "가\n나", "🦋".repeat(41)])("rejects invalid name %j", (name) => {
    expect(
      executeCommand(createWorld(0), {
        version: 1,
        expectedRevision: 0,
        type: "RENAME_WORLD",
        name,
      }),
    ).toEqual({ ok: false, error: "INVALID_NAME" });
  });

  it("rejects incompatible versions, invalid quantities and unsafe counter advances", () => {
    const world = createWorld(99);
    for (const invalid of [{ schemaVersion: 3 }, { rulesVersion: 4 }, { rulesVersion: 8 }]) {
      expect(executeCommand({ ...world, ...invalid } as WorldState, command)).toEqual({
        ok: false,
        error: "INCOMPATIBLE_WORLD",
      });
    }
    for (const invalid of [
      { rngState: -1 },
      { tick: NaN },
      { stats: { ...world.stats, happiness: 101 } },
      { resources: { ...world.resources, population: 1.5 } },
      { resources: { ...world.resources, food: -1 } },
      { resources: { ...world.resources, territory: 0 } },
      { resources: { ...world.resources, treasury: Number.MAX_SAFE_INTEGER } },
      { stats: { ...world.stats, technology: Infinity } },
    ]) {
      expect(executeCommand({ ...world, ...invalid }, command)).toEqual({
        ok: false,
        error: "INVALID_WORLD",
      });
    }
    const revision = Number.MAX_SAFE_INTEGER - 1;
    const last = { ...world, tick: revision, revision };
    expect(executeCommand(last, { ...command, ticks: 2, expectedRevision: revision })).toEqual({
      ok: false,
      error: "COUNTER_OVERFLOW",
    });
    expect(step(last).tick).toBe(Number.MAX_SAFE_INTEGER);
  });
});
