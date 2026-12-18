import type { Action, Changes } from "./actions";
import type { CivilizationAgeId, CoreStatId } from "./catalog";
import { EVENTS, type EventId } from "./event-catalog";
import type { WorldState } from "./world";

// Conditions are checked against closing balances, not the original choice preview.
export const CONSEQUENCES = {
  research: {
    action: "RESEARCH",
    delay: 6,
    title: "새 농법의 확산",
    target: "technology",
    followUp: "workshop",
    hint: "안정이 40 이상이면 제자들이 새 농법을 전파해요.",
  },
  solidarity: {
    action: "DISTRIBUTE",
    delay: 5,
    title: "마을 상호부조",
    target: "stability",
    followUp: "cooperative",
    hint: "식량이 반년 치 이상이면 민심과 안정이 오르고, 부족하면 둘 다 떨어져요.",
  },
  industry: {
    action: "INVEST",
    delay: 7,
    title: "장터의 성장",
    target: "economy",
    followUp: "workshop",
    hint: "민심이 45 이상이면 교역이 늘지만 환경에 부담이 남아요.",
  },
  forest: {
    action: "PROTECT",
    delay: 10,
    title: "되살아난 숲",
    target: "environment",
    followUp: "watershed",
    hint: "환경이 30 이상이면 어린 나무가 자라 숲을 이뤄요.",
  },
  burden: {
    action: "TAX",
    delay: 5,
    title: "세금의 기억",
    target: "happiness",
    followUp: "cooperative",
    hint: "국가 재정이 인구의 절반 이상이면 민심이 오르고, 부족하면 민심과 안정이 떨어져요.",
  },
} as const satisfies Record<
  string,
  {
    action: Action["type"];
    delay: number;
    title: string;
    target: CoreStatId;
    followUp: EventId;
    hint: string;
  }
>;
export type ConsequenceKind = keyof typeof CONSEQUENCES;
const kinds = Object.keys(CONSEQUENCES) as ConsequenceKind[];
export const WINDOW_YEARS = 12;
export interface Consequence {
  readonly id: string;
  readonly eventId: string;
  readonly definitionId: EventId;
  readonly choiceId: string;
  readonly sourceTick: number;
  readonly dueTick: number;
  readonly kind: ConsequenceKind;
}
export interface Impact {
  enabledAge?: CivilizationAgeId;
  source: Consequence;
  tick: number;
  status: "applied" | "cancelled" | "limited";
  reason: string;
  changes: Changes;
}

export function planConsequences(
  world: WorldState,
  definitionId: EventId,
  choiceId: string,
  actions: readonly Action[],
) {
  const eventId = `${world.seed}-${world.tick}-${definitionId}`;
  return kinds
    .filter((kind) => actions.some((a) => a.type === CONSEQUENCES[kind].action))
    .map((kind) => ({
      id: `${eventId}/${choiceId}/${kind}`,
      eventId,
      definitionId,
      choiceId,
      kind,
      sourceTick: world.tick,
      dueTick: world.tick + CONSEQUENCES[kind].delay,
    }));
}

function order(a: Consequence, b: Consequence) {
  return (
    a.dueTick - b.dueTick || a.sourceTick - b.sourceTick || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
}
export function validConsequences(world: WorldState) {
  const items = world.consequences;
  if (!Array.isArray(items) || Object.keys(items).length !== items.length) return false;
  const origins = new Map<number, string>();
  return items.every((item: Consequence, i: number) => {
    if (!item || typeof item.kind !== "string" || !Object.hasOwn(CONSEQUENCES, item.kind))
      return false;
    const rule = CONSEQUENCES[item.kind];
    const event = EVENTS.find((e) => e.id === item.definitionId);
    const choice = event?.choices.find((c) => c.id === item.choiceId);
    const previous = items[i - 1];
    const origin = `${item.eventId}/${item.choiceId}`;
    if (origins.has(item.sourceTick) && origins.get(item.sourceTick) !== origin) return false;
    origins.set(item.sourceTick, origin);
    return (
      !!choice &&
      choice.actions.some((a) => a.type === rule.action) &&
      Number.isSafeInteger(item.sourceTick) &&
      item.sourceTick > 0 &&
      item.sourceTick <= world.tick &&
      !(item.sourceTick === world.tick && world.pendingEvent !== null) &&
      (world.lastEventTicks?.[item.definitionId] ?? 0) >= item.sourceTick &&
      item.eventId === `${world.seed}-${item.sourceTick}-${item.definitionId}` &&
      item.id === `${item.eventId}/${item.choiceId}/${item.kind}` &&
      Number.isSafeInteger(item.dueTick) &&
      item.dueTick === item.sourceTick + rule.delay &&
      world.tick - item.dueTick < WINDOW_YEARS &&
      (!previous || order(previous, item) < 0)
    );
  });
}

// Only a successfully resolved project remains as an event candidate. The oldest one wins ties.
export function causeFor(world: WorldState, event: EventId | null) {
  return world.consequences.find(
    (c) => c.dueTick <= world.tick && CONSEQUENCES[c.kind].followUp === event,
  );
}
export function afterOffer(world: WorldState, add: readonly Consequence[] = []) {
  const used = causeFor(world, world.pendingEvent);
  return [...world.consequences.filter((c) => c !== used), ...add]
    .map((c) => ({ ...c }))
    .sort(order);
}

type Outcome = { reason: string; deltas?: Partial<Record<CoreStatId, number>> };
function assess(
  kind: ConsequenceKind,
  stats: WorldState["stats"],
  resources: WorldState["resources"],
): Outcome {
  if (!resources.population) return { reason: "남은 주민이 없어 계획이 중단됐어요." };
  switch (kind) {
    case "research":
      if (stats.stability < 40) return { reason: "불안이 계속돼 제자들이 흩어졌어요." };
      return resources.food >= resources.population
        ? {
            reason: "식량에 여유가 있어 이웃 농가까지 새 농법을 시험했어요.",
            deltas: { technology: 4, economy: 2 },
          }
        : {
            reason: "식량 사정이 어려워 일부 농가만 기술을 전수받았어요.",
            deltas: { technology: 2 },
          };
    case "solidarity":
      return resources.food * 2 >= resources.population
        ? {
            reason: "주민들이 곡식을 다시 모아 공동 창고를 채웠어요.",
            deltas: { stability: 5, happiness: 3 },
          }
        : {
            reason: "공동 창고가 비면서 배급 순서를 두고 다툼이 났어요.",
            deltas: { stability: -4, happiness: -3 },
          };
    case "industry":
      return stats.happiness >= 45
        ? {
            reason: "새 상점이 들어서고 하천에 폐수가 늘었어요.",
            deltas: { economy: 5, environment: stats.environment < 50 ? -7 : -3 },
          }
        : { reason: "주민들이 장터를 떠나 빈 점포가 늘었어요.", deltas: { economy: -3 } };
    case "forest":
      return stats.environment >= 30
        ? {
            reason: "상류에 뿌리내린 나무들이 흙의 유실을 줄였어요.",
            deltas: { environment: 6, stability: 2 },
          }
        : { reason: "토양이 메말라 묘목이 뿌리내리지 못했어요." };
    case "burden":
      return resources.treasury * 2 >= resources.population
        ? {
            reason: "국고가 회복돼 세금 부담을 감수한 주민들의 신뢰가 높아졌어요.",
            deltas: { happiness: 2 },
          }
        : {
            reason: "세금을 걷고도 국고가 부족해 주민들의 신뢰가 낮아졌어요.",
            deltas: { happiness: -6, stability: -3 },
          };
  }
}

export function settleConsequences(
  world: WorldState,
  stats: WorldState["stats"],
  resources: WorldState["resources"],
) {
  const tick = world.tick + 1;
  const next = { ...stats };
  const impacts: Impact[] = [];
  const consequences = afterOffer(world).filter((source) => {
    if (source.dueTick !== tick) return tick - source.dueTick < WINDOW_YEARS;
    const { reason, deltas } = assess(source.kind, stats, resources);
    const changes: Changes = {};
    if (deltas)
      for (const key of Object.keys(deltas) as CoreStatId[]) {
        const value = Math.max(0, Math.min(100, next[key] + (deltas[key] ?? 0)));
        if (value !== next[key]) changes[key] = value - next[key];
        next[key] = value;
      }
    const applied = Object.keys(changes).length > 0;
    impacts.push({
      tick,
      source: { ...source },
      status: applied ? "applied" : deltas ? "limited" : "cancelled",
      reason,
      changes,
    });
    return applied;
  });
  return { stats: next, consequences, impacts };
}
