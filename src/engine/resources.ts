import { annualWork, benefit, type Work } from "./workplaces";
import { AGES, ANNUAL } from "./rules";
import type { Modifiers } from "./civilization";
import type { WorldState } from "./world";

export interface AnnualBalance {
  readonly ageAtStart: WorldState["age"];
  readonly work?: readonly Work[];
  readonly capacity: number;
  readonly harvest: number;
  readonly spoiled: number;
  readonly consumed: number;
  readonly foodShortfall: number;
  readonly foodOverflow: number;
  readonly births: number;
  readonly deaths: number;
  readonly revenue: number;
  readonly upkeepPaid: number;
  readonly unpaid: number;
  readonly treasuryOverflow: number;
}

export function settleResources(
  world: WorldState,
  weather: WorldState["weather"],
  bonuses: Modifiers,
): {
  resources: WorldState["resources"];
  balance: AnnualBalance;
} {
  const { population, territory, food, treasury } = world.resources;
  const { stats, age } = world;
  const infrastructure = AGES[age];
  const capacity = territory * infrastructure.capacityPerLand;
  const farm = ANNUAL.food;
  const yieldPercent =
    farm.baseYield +
    bonuses.harvestBonus +
    infrastructure.harvestBonus +
    Math.floor(
      (stats.environment * farm.environmentWeight + stats.technology * farm.technologyWeight) / 100,
    ) +
    (weather === "rain" ? farm.rainBonus : 0);
  const loss = Math.ceil((food * farm.spoilage) / 100);
  const work = annualWork(world, weather, loss);
  const harvest =
    Math.floor((Math.min(population, capacity) * yieldPercent) / 100) + benefit(work, "harvest");
  const spoiled = loss - benefit(work, "preserved");
  const available = food - spoiled + harvest;
  const consumed = Math.min(population, available);
  const foodShortfall = population - consumed;
  const stored = Math.min(available - consumed, capacity * farm.storageYears);
  const foodOverflow = available - consumed - stored;

  const people = ANNUAL.population;
  const canGrow =
    population >= 2 &&
    population < capacity &&
    !foodShortfall &&
    stats.happiness >= people.minimumHappiness;
  const supported = Math.floor((stored * 12) / people.reserveMonths);
  // Spread fractional births over time so small settlements can still recover.
  const rate = population * people.growth;
  const phase = world.tick % 100;
  const potential = Math.floor(((phase + 1) * rate) / 100) - Math.floor((phase * rate) / 100);
  const births = canGrow
    ? Math.min(capacity - population, potential, Math.max(0, supported - population))
    : 0;
  const deaths = Math.min(
    population,
    Math.ceil((foodShortfall * people.famineLoss) / 100) +
      Math.ceil((Math.max(0, population - capacity) * people.crowdingLoss) / 100),
  );

  // Only the opening population works, consumes and pays taxes this year.
  const fund = ANNUAL.treasury;
  const taxRate =
    fund.baseTax +
    Math.floor((stats.economy * fund.economyWeight + stats.stability * fund.stabilityWeight) / 100);
  const revenue =
    Math.floor((consumed * taxRate * bonuses.revenuePercent) / 10_000) + benefit(work, "revenue");
  const expenseRate =
    fund.baseUpkeep +
    infrastructure.upkeep +
    Math.floor(
      (stats.security * fund.securityWeight + stats.technology * fund.technologyWeight) / 100,
    );
  const due =
    population === 0
      ? 0
      : Math.ceil((population * expenseRate) / 100) +
        territory * fund.landCost +
        Math.ceil((treasury * fund.administration) / 100);
  const upkeepPaid = Math.min(due, treasury + revenue);
  const unpaid = due - upkeepPaid;
  const surplus = treasury + revenue - upkeepPaid;
  const reserve = Math.min(surplus, territory * fund.vaultPerLand);

  return {
    resources: {
      population: population + births - deaths,
      food: stored,
      treasury: reserve,
      territory,
    },
    balance: {
      ageAtStart: age,
      ...(work.length ? { work } : {}),
      capacity,
      harvest,
      spoiled,
      consumed,
      foodShortfall,
      foodOverflow,
      births,
      deaths,
      revenue,
      upkeepPaid,
      unpaid,
      treasuryOverflow: surplus - reserve,
    },
  };
}
