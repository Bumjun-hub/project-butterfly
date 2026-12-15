import { CORE_STATS, type CoreStatId, RESOURCES, type ResourceId } from "./catalog";
import { modifiers } from "./civilization";
import { AGES, ANNUAL, LIMITS } from "./rules";
import type { WorldState } from "./world";

// Only these engine-owned operations may be composed into a choice.
const targets = {
  TAX: "market",
  TRADE: "food",
  BUILD: "irrigation",
  DISTRIBUTE: "food",
  REGULATE: "water",
  PROTECT: "forest",
  RESEARCH: "farming",
  NEGOTIATE: "council",
  INVEST: "market",
  EXPAND: "territory",
} as const;

export type Action = {
  [K in keyof typeof targets]: { readonly type: K; readonly target: (typeof targets)[K] };
}[keyof typeof targets];

export type Changes = Partial<Record<CoreStatId | ResourceId, number>>;
type ErrorCode = "INVALID_ACTION" | "PREREQUISITE" | "INSUFFICIENT_RESOURCES" | "CAPACITY";
type ActionResult =
  | { ok: false; error: ErrorCode }
  | { ok: true; stats: WorldState["stats"]; resources: WorldState["resources"]; changes: Changes };

// Evaluate the whole sequence on private copies. Later actions see earlier costs and gains.
export function evaluateActions(world: WorldState, actions: readonly Action[]): ActionResult {
  const stats = { ...world.stats };
  const resources = { ...world.resources };
  const bonuses = modifiers(world);
  if (!actions.length || !resources.population) return { ok: false, error: "PREREQUISITE" };

  for (const action of actions) {
    if (!action || !Object.hasOwn(targets, action.type) || targets[action.type] !== action.target) {
      return { ok: false, error: "INVALID_ACTION" };
    }
    switch (action.type) {
      case "TAX":
        resources.treasury += Math.ceil(resources.population / 10);
        stats.happiness -= 8;
        stats.stability -= 3;
        break;
      case "TRADE":
        resources.food -= 30;
        resources.treasury += Math.floor(
          ((10 + Math.floor(stats.economy / 5)) * bonuses.salePercent) / 100,
        );
        break;
      case "BUILD":
        if (stats.technology < 15) return { ok: false, error: "PREREQUISITE" };
        resources.treasury -= 30;
        resources.food += Math.ceil(resources.population / 3);
        stats.environment -= 6;
        break;
      case "DISTRIBUTE":
        resources.food -= Math.ceil((resources.population * bonuses.distributionPercent) / 100);
        stats.happiness += 10;
        stats.stability += 4;
        break;
      case "REGULATE":
        stats.environment += 10;
        stats.economy -= 6;
        stats.happiness -= 3;
        break;
      case "PROTECT":
        resources.treasury -= 15;
        stats.environment += 8 + Math.floor(stats.technology / 10) + bonuses.forestBonus;
        break;
      case "RESEARCH":
        if (stats.stability < ANNUAL.research.minimumStability || stats.technology >= 100) {
          return { ok: false, error: "PREREQUISITE" };
        }
        resources.treasury -= bonuses.researchCost;
        stats.technology += 3;
        break;
      case "NEGOTIATE":
        stats.economy -= 4;
        stats.happiness += 5;
        stats.stability += 8;
        break;
      case "INVEST":
        resources.treasury -= 18;
        stats.economy += 8;
        stats.environment -= 5;
        break;
      case "EXPAND":
        if (world.age === "settlement" || stats.technology < 30) {
          return { ok: false, error: "PREREQUISITE" };
        }
        resources.treasury -= bonuses.expansionCost;
        resources.food -= 60;
        resources.territory += 1;
        stats.environment -= 12;
        stats.stability -= 5;
        break;
      default:
        return { ok: false, error: "INVALID_ACTION" };
    }
    for (const { id } of CORE_STATS) stats[id] = Math.min(100, Math.max(0, stats[id]));
    for (const { id } of RESOURCES) {
      if (resources[id] < 0) return { ok: false, error: "INSUFFICIENT_RESOURCES" };
      if (!Number.isSafeInteger(resources[id]) || resources[id] > LIMITS[id]) {
        return { ok: false, error: "CAPACITY" };
      }
    }
    const { territory, treasury, food } = resources;
    if (
      treasury > territory * ANNUAL.treasury.vaultPerLand ||
      food > territory * AGES[world.age].capacityPerLand * ANNUAL.food.storageYears
    ) {
      return { ok: false, error: "CAPACITY" };
    }
  }
  const changes: Changes = {};
  for (const { id } of CORE_STATS) {
    if (world.stats[id] !== stats[id]) changes[id] = stats[id] - world.stats[id];
  }
  for (const { id } of RESOURCES) {
    if (world.resources[id] !== resources[id]) changes[id] = resources[id] - world.resources[id];
  }
  return { ok: true, stats, resources, changes };
}
