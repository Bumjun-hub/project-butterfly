import type { CivilizationAgeId } from "./catalog";
import type { WorldState } from "./world";

// Each tick covers one year. Percentages use whole points, quantities use whole units.
export const EVENT_TIMING = { base: 0.25, afterYears: 4, bonus: 0.1 } as const;

export const LIMITS = {
  territory: 1_000_000,
  population: 1_000_000_000,
  food: 2_000_000_000,
  treasury: 2_000_000_000,
} as const;

export const ANNUAL = {
  food: {
    baseYield: 51,
    environmentWeight: 60,
    technologyWeight: 30,
    rainBonus: 30,
    spoilage: 6,
    storageYears: 2,
  },
  population: {
    growth: 2,
    minimumHappiness: 45,
    reserveMonths: 6,
    famineLoss: 25,
    crowdingLoss: 10,
  },
  treasury: {
    vaultPerLand: 1000,
    baseTax: 6,
    economyWeight: 12,
    stabilityWeight: 4,
    baseUpkeep: 2,
    securityWeight: 10,
    technologyWeight: 4,
    administration: 2,
    landCost: 1,
  },
  research: { minimumStability: 40, economyWeight: 45 },
  economy: {
    limit: 3,
    base: 5,
    technology: 0.4,
    stability: 0.32,
    security: 0.2,
    environment: 0.08,
    hunger: 35,
    shortfall: 20,
  },
  happiness: {
    limit: 6,
    base: 10,
    reserves: 25,
    environment: 0.3,
    economy: 0.25,
    security: 0.15,
    hunger: 60,
    crowding: 30,
    shortfall: 20,
  },
  security: { limit: 3, base: 15, economy: 0.4, technology: 0.2, stability: 0.2 },
  environment: { limit: 2, base: 98, density: 0.095, economy: 0.26, technology: 0.1, rain: 6 },
  stability: {
    limit: 4,
    base: 10,
    happiness: 0.5,
    security: 0.3,
    funding: 15,
    hunger: 50,
    crowding: 25,
  },
} as const;

interface AgeRules {
  capacityPerLand: number;
  harvestBonus: number;
  upkeep: number;
  researchBase: number;
  promotion: {
    to: CivilizationAgeId;
    technology: number;
    population: number;
    foodMonths: number;
    treasury: number;
    stability: number;
    economy: number;
  } | null;
}

export const AGES: Record<CivilizationAgeId, AgeRules> = {
  settlement: {
    capacityPerLand: 150,
    harvestBonus: 0,
    upkeep: 1,
    researchBase: 10,
    promotion: {
      to: "agricultural",
      technology: 18,
      population: 115,
      foodMonths: 16,
      treasury: 60,
      stability: 45,
      economy: 30,
    },
  },
  agricultural: {
    capacityPerLand: 280,
    harvestBonus: 1,
    upkeep: 3,
    researchBase: 26,
    promotion: {
      to: "urban",
      technology: 42,
      population: 190,
      foodMonths: 22,
      treasury: 120,
      stability: 55,
      economy: 48,
    },
  },
  urban: {
    capacityPerLand: 450,
    harvestBonus: 5,
    upkeep: 4,
    researchBase: 44,
    promotion: null,
  },
};

/** Check the closing balances once. The new infrastructure applies next year. */
export function nextAge(
  current: CivilizationAgeId,
  stats: WorldState["stats"],
  resources: WorldState["resources"],
): CivilizationAgeId {
  const gate = AGES[current].promotion;
  if (!gate) return current;
  const qualifies =
    stats.technology >= gate.technology &&
    stats.stability >= gate.stability &&
    stats.economy >= gate.economy &&
    resources.population >= gate.population &&
    resources.food * 12 >= resources.population * gate.foodMonths &&
    resources.treasury >= gate.treasury;
  return qualifies ? gate.to : current;
}
