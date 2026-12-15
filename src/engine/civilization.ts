import type { Action } from "./actions";
import type { WorldState } from "./world";

export const TRAITS = {
  community: {
    name: "강한 공동체",
    happiness: 4,
    distributionPercent: 15,
    description: "민심 목표 +4, 식량 배급 비용을 인구의 15%로 절감",
  },
  scholars: {
    name: "학문을 사랑하는 민족",
    researchLimit: 3,
    researchDiscount: 5,
    description: "자동 연구 한도 +3, 농법 연구 비용 5 감소",
  },
  stewardship: {
    name: "자연과의 공존",
    description: "환경 목표 +4, 숲 복원 효과 +5",
    environment: 4,
    forestBonus: 5,
  },
  pioneers: {
    name: "개척자의 정신",
    occupancyPercent: 80,
    expansionDiscount: 20,
    description: "수용력 80%부터 개척 논의 가능, 확장 비용 20 감소",
  },
} as const;

export const EFFECTS = {
  scarcity: {
    name: "식량 부족",
    enterMonths: 3,
    releaseMonths: 9,
    happiness: -6,
    description: "민심 목표 −6, 호황 억제, 주민 갈등 가능",
    duration: null,
    group: "economy",
    priority: 2,
  },
  boom: {
    name: "경제 호황",
    revenuePercent: 110,
    salePercent: 120,
    description: "세입 10% 증가, 곡물 판매 수익 20% 증가",
    duration: 4,
    group: "economy",
    priority: 1,
  },
  innovation: {
    name: "기술 혁신기",
    harvestBonus: 4,
    researchLimit: 2,
    description: "수확률 +4%p, 자동 연구 한도 +2",
    duration: 5,
    group: "research",
    priority: 1,
  },
  unrest: {
    name: "시민 불만",
    enterHappiness: 50,
    releaseHappiness: 65,
    stability: -4,
    revenuePercent: 90,
    description: "안정 목표 −4, 세입 10% 감소",
    duration: null,
    group: "society",
    priority: 1,
  },
} as const;

export type TraitId = keyof typeof TRAITS;
export type EffectId = keyof typeof EFFECTS;
type TimedId = {
  [K in EffectId]: (typeof EFFECTS)[K]["duration"] extends number ? K : never;
}[EffectId];
type Effects = Partial<Record<EffectId, number | null>>;

export interface Civilization {
  readonly traits: readonly TraitId[];
  // Timed effects store their last affected settlement year. Conditional effects use null.
  readonly effects: Readonly<Effects>;
}

const grants: Partial<Record<Action["type"], { trait?: TraitId; effect?: TimedId }>> = {
  DISTRIBUTE: { trait: "community" },
  PROTECT: { trait: "stewardship" },
  EXPAND: { trait: "pioneers" },
  RESEARCH: { trait: "scholars", effect: "innovation" },
  INVEST: { effect: "boom" },
};

const ids = (effects: Civilization["effects"]) => Object.keys(effects) as EffectId[];

export function validCivilization(world: WorldState): boolean {
  const { traits, effects, tick } = world;
  if (
    !Array.isArray(traits) ||
    traits.length > Object.keys(TRAITS).length ||
    !effects ||
    typeof effects !== "object" ||
    Array.isArray(effects)
  ) {
    return false;
  }
  for (let i = 0; i < traits.length; i++) {
    const trait = traits[i];
    if (
      typeof trait !== "string" ||
      !Object.hasOwn(TRAITS, trait) ||
      (i > 0 && traits[i - 1] >= trait)
    ) {
      return false;
    }
  }
  return ids(effects).every((id) => {
    if (!Object.hasOwn(EFFECTS, id)) return false;
    const end = effects[id];
    const duration = EFFECTS[id].duration;
    return duration === null
      ? end === null
      : typeof end === "number" &&
          Number.isSafeInteger(end) &&
          end > tick &&
          end - tick <= duration;
  });
}

// Suppressed effects retain their original end year. Priority ties use ascending IDs.
export function activeEffects(effects: Civilization["effects"]): EffectId[] {
  const ranked = ids(effects).sort(
    (a, b) => EFFECTS[b].priority - EFFECTS[a].priority || (a < b ? -1 : a > b ? 1 : 0),
  );
  const groups = new Set<string>();
  return ranked.filter((id) => {
    const { group } = EFFECTS[id];
    if (groups.has(group)) return false;
    groups.add(group);
    return true;
  });
}

// Close the year (or a completed choice) before evaluating the next event.
export function refreshEffects(
  world: Pick<WorldState, "effects" | "tick" | "resources" | "stats">,
): Effects {
  const { population, food } = world.resources;
  if (!population) return {};
  const effects = { ...world.effects };
  for (const id of ids(effects)) {
    const end = effects[id];
    if (typeof end === "number" && end <= world.tick) delete effects[id];
  }
  const { scarcity, unrest } = EFFECTS;
  if (food * 12 <= population * scarcity.enterMonths) effects.scarcity = null;
  else if (food * 12 >= population * scarcity.releaseMonths) delete effects.scarcity;
  if (world.stats.happiness <= unrest.enterHappiness) effects.unrest = null;
  else if (world.stats.happiness >= unrest.releaseHappiness) delete effects.unrest;
  return effects;
}

export function afterChoice(world: WorldState, actions: readonly Action[]) {
  const traits = new Set(world.traits);
  const effects = refreshEffects(world);
  for (const { type } of actions) {
    const grant = grants[type];
    if (grant?.trait) traits.add(grant.trait);
    if (grant?.effect) {
      const end = world.tick + EFFECTS[grant.effect].duration;
      if (!Number.isSafeInteger(end)) return null;
      effects[grant.effect] = end;
    }
  }
  return { traits: [...traits].sort(), effects };
}

export function modifiers(civilization: Civilization) {
  const { traits, effects } = civilization;
  const active = activeEffects(effects);
  const boom = active.includes("boom") ? EFFECTS.boom : undefined;
  const innovation = active.includes("innovation") ? EFFECTS.innovation : undefined;
  const unrest = active.includes("unrest") ? EFFECTS.unrest : undefined;
  const community = traits.includes("community") ? TRAITS.community : undefined;
  const scholars = traits.includes("scholars") ? TRAITS.scholars : undefined;
  const stewardship = traits.includes("stewardship") ? TRAITS.stewardship : undefined;
  return {
    happiness:
      (community?.happiness ?? 0) + (active.includes("scarcity") ? EFFECTS.scarcity.happiness : 0),
    environment: stewardship?.environment ?? 0,
    stability: unrest?.stability ?? 0,
    researchLimit: (scholars?.researchLimit ?? 0) + (innovation?.researchLimit ?? 0),
    harvestBonus: innovation?.harvestBonus ?? 0,
    revenuePercent: ((boom?.revenuePercent ?? 100) * (unrest?.revenuePercent ?? 100)) / 100,
    salePercent: boom?.salePercent ?? 100,
    distributionPercent: community?.distributionPercent ?? 20,
    researchCost: 25 - (scholars?.researchDiscount ?? 0),
    forestBonus: stewardship?.forestBonus ?? 0,
    expansionCost: 90 - (traits.includes("pioneers") ? TRAITS.pioneers.expansionDiscount : 0),
  };
}

export type Modifiers = ReturnType<typeof modifiers>;

export function describeCivilization(world: WorldState) {
  const active = activeEffects(world.effects);
  return {
    traits: world.traits.map((id) => ({
      id,
      name: TRAITS[id].name,
      description: TRAITS[id].description,
    })),
    effects: ids(world.effects)
      .sort()
      .map((id) => {
        const end = world.effects[id];
        const { name, description } = EFFECTS[id];
        return {
          id,
          name,
          description,
          active: active.includes(id),
          remainingYears: typeof end === "number" ? end - world.tick : null,
        };
      }),
  };
}
