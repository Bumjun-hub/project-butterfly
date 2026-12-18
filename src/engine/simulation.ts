import { WORKPLACES } from "./workplaces";
import { CIVILIZATION_AGES, CORE_STATS, RESOURCES } from "./catalog";
import { modifiers, refreshEffects, validCivilization } from "./civilization";
import { afterOffer, type Impact, settleConsequences, validConsequences } from "./consequences";
import {
  getPendingEvent,
  type Resolution,
  resolveChoice,
  scheduleEvent,
  validEvents,
} from "./events";
import { isUint32 } from "./random";
import { type AnnualBalance, settleResources } from "./resources";
import { AGES, LIMITS, nextAge } from "./rules";
import { updateStats } from "./stats";
import { RULES_VERSION, SCHEMA_VERSION, sampleWeather, type WorldState } from "./world";

export const COMMAND_VERSION = 1;
export const MAX_TICKS_PER_COMMAND = 10_000;
const MAX_NAME_LENGTH = 40;

export type WorldCommand = {
  readonly version: typeof COMMAND_VERSION;
  readonly expectedRevision: number;
} & (
  | { readonly type: "ADVANCE"; readonly ticks: number }
  | { readonly type: "SKIP_EVENT"; readonly eventId: string }
  | { readonly type: "RENAME_WORLD"; readonly name: string }
  | { readonly type: "CHOOSE"; readonly eventId: string; readonly choiceId: string }
);

export type CommandError =
  | "INCOMPATIBLE_WORLD"
  | "INVALID_WORLD"
  | "UNSUPPORTED_VERSION"
  | "INVALID_COMMAND"
  | "STALE_REVISION"
  | "STALE_EVENT"
  | "INVALID_CHOICE"
  | "INVALID_TICKS"
  | "INVALID_NAME"
  | "COUNTER_OVERFLOW";

export type CommandResult =
  | {
      readonly ok: true;
      readonly world: WorldState;
      readonly lastYear: AnnualBalance | null;
      readonly resolution: Resolution | null;
      /** Closing state immediately before the final year's event draw, when it produced an event. */
      readonly beforeEvent?: WorldState;
      readonly impacts?: readonly Impact[];
    }
  | { readonly ok: false; readonly error: CommandError };

function validName(name: string): boolean {
  return (
    typeof name === "string" &&
    name.length > 0 &&
    name === name.trim() &&
    !/\p{Cc}/u.test(name) &&
    name.length <= MAX_NAME_LENGTH * 2 &&
    Array.from(name).length <= MAX_NAME_LENGTH
  );
}

function validState(world: WorldState): boolean {
  return (
    isUint32(world.seed) &&
    isUint32(world.rngState) &&
    Number.isSafeInteger(world.tick) &&
    world.tick >= 0 &&
    Number.isSafeInteger(world.revision) &&
    world.revision >= world.tick &&
    validName(world.name) &&
    CIVILIZATION_AGES.some(({ id }) => id === world.age) &&
    (world.weather === "clear" || world.weather === "rain") &&
    CORE_STATS.every(({ id }) => {
      const value = world.stats?.[id];
      return Number.isFinite(value) && value >= 0 && value <= 100;
    }) &&
    world.resources?.territory > 0 &&
    RESOURCES.every(({ id }) => {
      const value = world.resources?.[id];
      return Number.isSafeInteger(value) && value >= 0 && value <= LIMITS[id];
    }) &&
    Array.isArray(world.buildings) &&
    world.buildings.length <= Object.keys(WORKPLACES).length &&
    new Set(world.buildings).size === world.buildings.length &&
    world.buildings.every((id) => typeof id === "string" && Object.hasOwn(WORKPLACES, id)) &&
    (world.legacyThrough === undefined ||
      (Number.isSafeInteger(world.legacyThrough) &&
        world.legacyThrough > 0 &&
        world.legacyThrough <= world.tick)) &&
    (world.legacyEventsThrough === undefined ||
      (Number.isSafeInteger(world.legacyEventsThrough) && world.legacyEventsThrough > 0)) &&
    validCivilization(world) &&
    validConsequences(world) &&
    validEvents(world)
  );
}

// Only the per-tick transition consumes randomness. Command boundaries have no effect.
function nextTick(world: WorldState) {
  const climate = sampleWeather(world.rngState);
  const bonuses = modifiers(world);
  const { resources, balance } = settleResources(world, climate.weather, bonuses);
  const annual = updateStats(world, resources, balance, climate.weather, bonuses);
  const { stats, consequences, impacts } = settleConsequences(world, annual, resources);
  const next: WorldState = {
    ...world,
    ...climate,
    pendingEvent: null,
    consequences,
    stats,
    resources,
    traits: [...world.traits],
    buildings: [...world.buildings],
    effects: refreshEffects({ effects: world.effects, tick: world.tick + 1, stats, resources }),
    tick: world.tick + 1,
    revision: world.revision + 1,
    age: nextAge(world.age, stats, resources),
  };
  // Attribute only gains on thresholds that the ordinary annual balance missed.
  const gate = AGES[world.age].promotion;
  if (gate && next.age !== world.age) {
    const gates = ["technology", "economy", "stability"] as const;
    for (const impact of impacts) {
      if (gates.some((key) => annual[key] < gate[key] && (impact.changes[key] ?? 0) > 0))
        impact.enabledAge = next.age;
    }
  }
  return { next: { ...next, ...scheduleEvent(next) }, beforeDraw: next, balance, impacts };
}

export function executeCommand(world: WorldState, command: WorldCommand): CommandResult {
  if (world.schemaVersion !== SCHEMA_VERSION || world.rulesVersion !== RULES_VERSION) {
    return { ok: false, error: "INCOMPATIBLE_WORLD" };
  }
  if (!validState(world)) return { ok: false, error: "INVALID_WORLD" };
  if (!command || typeof command !== "object") return { ok: false, error: "INVALID_COMMAND" };
  if (command.version !== COMMAND_VERSION) return { ok: false, error: "UNSUPPORTED_VERSION" };
  if (!Number.isSafeInteger(command.expectedRevision) || command.expectedRevision < 0) {
    return { ok: false, error: "INVALID_COMMAND" };
  }
  if (command.expectedRevision !== world.revision) return { ok: false, error: "STALE_REVISION" };

  let next = world;
  let lastYear: AnnualBalance | null = null;
  const impacts: Impact[] = [];
  switch (command.type) {
    case "ADVANCE": {
      const { ticks } = command;
      if (!Number.isSafeInteger(ticks) || ticks < 1 || ticks > MAX_TICKS_PER_COMMAND) {
        return { ok: false, error: "INVALID_TICKS" };
      }
      // revision >= tick, so this protects both counters before the first draw.
      if (!Number.isSafeInteger(world.revision + ticks)) {
        return { ok: false, error: "COUNTER_OVERFLOW" };
      }
      for (let i = 0; i < ticks; i++) {
        const year = nextTick(next);
        next = year.next;
        lastYear = year.balance;
        impacts.push(...year.impacts);
        if (i === ticks - 1 && next.pendingEvent) {
          const prior = year.beforeDraw;
          const beforeEvent = {
            ...prior,
            // A rewind starts the new schedule immediately after this historical draw.
            ...(prior.legacyEventsThrough
              ? { legacyEventsThrough: Math.min(prior.tick, prior.legacyEventsThrough) }
              : {}),
            consequences: prior.consequences.map((item) => ({ ...item })),
            stats: { ...prior.stats },
            resources: { ...prior.resources },
            traits: [...prior.traits],
            buildings: [...prior.buildings],
            effects: { ...prior.effects },
            lastEventTicks: { ...prior.lastEventTicks },
          };
          return { ok: true, world: next, lastYear, resolution: null, beforeEvent, impacts };
        }
      }
      break;
    }
    case "CHOOSE": {
      if (typeof command.eventId !== "string" || typeof command.choiceId !== "string") {
        return { ok: false, error: "INVALID_COMMAND" };
      }
      if (!Number.isSafeInteger(world.revision + 1)) {
        return { ok: false, error: "COUNTER_OVERFLOW" };
      }
      const choice = resolveChoice(world, command.eventId, command.choiceId);
      if (!choice.ok) return choice;
      return { ...choice, lastYear: null };
    }
    case "SKIP_EVENT":
    case "RENAME_WORLD": {
      let name = world.name;
      if (command.type === "SKIP_EVENT") {
        if (typeof command.eventId !== "string") return { ok: false, error: "INVALID_COMMAND" };
        if (getPendingEvent(world)?.eventId !== command.eventId)
          return { ok: false, error: "STALE_EVENT" };
      } else {
        name = typeof command.name === "string" ? command.name.trim() : "";
        if (!validName(name) || name === world.name) return { ok: false, error: "INVALID_NAME" };
      }
      if (!Number.isSafeInteger(world.revision + 1)) {
        return { ok: false, error: "COUNTER_OVERFLOW" };
      }
      next = {
        ...world,
        name,
        pendingEvent: command.type === "SKIP_EVENT" ? null : world.pendingEvent,
        consequences:
          command.type === "SKIP_EVENT"
            ? afterOffer(world)
            : world.consequences.map((item) => ({ ...item })),
        revision: world.revision + 1,
        stats: { ...world.stats },
        resources: { ...world.resources },
        lastEventTicks: { ...world.lastEventTicks },
        traits: [...world.traits],
        buildings: [...world.buildings],
        effects: { ...world.effects },
      };
      break;
    }
    default:
      return { ok: false, error: "INVALID_COMMAND" };
  }

  return { ok: true, world: next, lastYear, resolution: null, impacts };
}

/** Advance exactly one tick without an external command. */
export function step(world: WorldState): WorldState {
  const result = executeCommand(world, {
    version: COMMAND_VERSION,
    expectedRevision: world.revision,
    type: "ADVANCE",
    ticks: 1,
  });
  if (!result.ok) throw new RangeError(result.error);
  return result.world;
}
