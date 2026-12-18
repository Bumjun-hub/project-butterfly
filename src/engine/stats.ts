import { benefit } from "./workplaces";
import type { AnnualBalance } from "./resources";
import type { Modifiers } from "./civilization";
import { AGES, ANNUAL } from "./rules";
import type { WorldState } from "./world";

function approach(value: number, target: number, limit: number): number {
  const bounded = Math.max(0, Math.min(100, Math.round(target)));
  return value + Math.max(-limit, Math.min(limit, bounded - value));
}

export function updateStats(
  world: WorldState,
  resources: WorldState["resources"],
  balance: AnnualBalance,
  weather: WorldState["weather"],
  bonuses: Modifiers,
): WorldState["stats"] {
  const s = world.stats;
  const { population, territory } = world.resources;
  if (population === 0) return { ...s };

  const hunger = balance.foodShortfall / population;
  const foodReserve = Math.min(1, resources.food / population);
  const funding =
    balance.unpaid === 0 ? 1 : balance.upkeepPaid / (balance.upkeepPaid + balance.unpaid);
  const crowding = Math.max(0, population / balance.capacity - 1);
  const density = population / territory;
  const { research, economy, happiness, security, environment, stability } = ANNUAL;
  const researchLimit =
    AGES[world.age].researchBase +
    Math.floor((s.economy * research.economyWeight) / 100) +
    bonuses.researchLimit +
    benefit(balance.work, "researchLimit");
  const canResearch =
    hunger === 0 &&
    funding === 1 &&
    s.stability >= research.minimumStability &&
    resources.treasury > 0 &&
    s.technology < researchLimit;

  // All targets use opening stats. Updating one stat never changes another's inputs this year.
  return {
    economy: approach(
      s.economy,
      economy.base +
        benefit(balance.work, "economy") +
        s.technology * economy.technology +
        s.stability * economy.stability +
        s.security * economy.security +
        s.environment * economy.environment -
        economy.hunger * hunger -
        economy.shortfall * (1 - funding),
      economy.limit,
    ),
    technology: canResearch ? Math.min(100, s.technology + 1) : s.technology,
    happiness: approach(
      s.happiness,
      happiness.base +
        bonuses.happiness +
        happiness.reserves * foodReserve +
        s.environment * happiness.environment +
        s.economy * happiness.economy +
        s.security * happiness.security -
        happiness.hunger * hunger -
        happiness.crowding * crowding -
        happiness.shortfall * (1 - funding),
      happiness.limit,
    ),
    security: approach(
      s.security,
      (security.base +
        benefit(balance.work, "security") +
        s.economy * security.economy +
        s.technology * security.technology +
        s.stability * security.stability) *
        funding,
      security.limit,
    ),
    environment: approach(
      s.environment,
      environment.base +
        benefit(balance.work, "environment") +
        bonuses.environment -
        density * environment.density -
        s.economy * environment.economy -
        s.technology * environment.technology +
        (weather === "rain" ? environment.rain : 0),
      environment.limit,
    ),
    stability: approach(
      s.stability,
      stability.base +
        benefit(balance.work, "stability") +
        bonuses.stability +
        s.happiness * stability.happiness +
        s.security * stability.security +
        stability.funding * funding -
        stability.hunger * hunger -
        stability.crowding * crowding,
      stability.limit,
    ),
  };
}
