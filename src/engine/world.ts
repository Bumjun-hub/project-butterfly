import type { Landmark } from "./workplaces";
import type { CivilizationAgeId, CoreStatId, ResourceId } from "./catalog";
import type { EventId } from "./event-catalog";
import { draw, isUint32 } from "./random";
import type { Civilization } from "./civilization";
import type { Consequence } from "./consequences";

export const SCHEMA_VERSION = 5;
export const RULES_VERSION = 7;

export interface WorldState extends Civilization {
  readonly schemaVersion: typeof SCHEMA_VERSION;
  readonly rulesVersion: typeof RULES_VERSION;
  readonly seed: number;
  readonly rngState: number;
  readonly eventRngState: number;
  readonly pendingEvent: EventId | null;
  readonly buildings: readonly Landmark[];
  readonly legacyThrough?: number;
  readonly legacyEventsThrough?: number;
  readonly consequences: readonly Consequence[];
  readonly lastEventTicks: Readonly<Partial<Record<EventId, number>>>;
  readonly tick: number;
  readonly revision: number;
  readonly name: string;
  readonly age: CivilizationAgeId;
  readonly stats: Readonly<Record<CoreStatId, number>>;
  readonly resources: Readonly<Record<ResourceId, number>>;
  readonly weather: "clear" | "rain";
}

// Year zero, before the first harvest.
const SETTLEMENT = {
  name: "첫 정착지",
  age: "settlement",
  stats: {
    economy: 30,
    technology: 10,
    happiness: 60,
    security: 40,
    environment: 80,
    stability: 50,
  },
  resources: { population: 100, food: 120, treasury: 50, territory: 1 },
  extraFoodMax: 40,
} as const;

export function createWorld(seed: number): WorldState {
  if (!isUint32(seed)) throw new RangeError("Expected a uint32 world seed");
  const stock = draw(seed);
  return {
    schemaVersion: SCHEMA_VERSION,
    rulesVersion: RULES_VERSION,
    seed: seed >>> 0,
    ...sampleWeather(stock.state),
    eventRngState: (seed ^ 0x9e3779b9) >>> 0,
    pendingEvent: null,
    buildings: [],
    consequences: [],
    lastEventTicks: {},
    traits: [],
    effects: {},
    tick: 0,
    revision: 0,
    name: SETTLEMENT.name,
    age: SETTLEMENT.age,
    stats: { ...SETTLEMENT.stats },
    resources: {
      ...SETTLEMENT.resources,
      food: SETTLEMENT.resources.food + Math.floor(stock.value * (SETTLEMENT.extraFoodMax + 1)),
    },
  };
}

// One weather draw per year, shared by harvest and environmental recovery.
const RAIN_CHANCE = 0.3;

export function sampleWeather(state: number): Pick<WorldState, "rngState" | "weather"> {
  const { state: rngState, value } = draw(state);
  return { rngState, weather: value < RAIN_CHANCE ? "rain" : "clear" };
}
