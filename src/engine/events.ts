import { buildingsFor } from "./workplaces";
import { type Action, type Changes, evaluateActions } from "./actions";
import { afterChoice, type Civilization, type TraitId, type EffectId } from "./civilization";
import { type EventDefinition, type EventId, EVENTS } from "./event-catalog";
import { draw, isUint32 } from "./random";
import type { WorldState } from "./world";
import { afterOffer, causeFor, planConsequences, type Consequence } from "./consequences";

import { EVENT_TIMING } from "./rules";

const ordered = [...EVENTS].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

interface CivilizationChanges {
  gained: TraitId[];
  applied: Partial<Record<EffectId, number | null>>;
  ended: EffectId[];
}

function difference(before: Civilization, after: Civilization): CivilizationChanges {
  const applied: CivilizationChanges["applied"] = {};
  for (const id of Object.keys(after.effects) as EffectId[]) {
    const end = after.effects[id];
    if (end !== undefined && end !== before.effects[id]) applied[id] = end;
  }
  return {
    gained: after.traits.filter((id) => !before.traits.includes(id)),
    applied,
    ended: (Object.keys(before.effects) as EffectId[]).filter(
      (id) => after.effects[id] === undefined,
    ),
  };
}

type CatalogEvent = EventDefinition & { id: EventId };
function available(world: WorldState, event: CatalogEvent) {
  return event.choices.flatMap((choice) => {
    if (choice.unlocked && !choice.unlocked(world)) return [];
    const result = evaluateActions(world, choice.actions);
    if (!result.ok || !Object.keys(result.changes).length) return [];
    const civilization = afterChoice(
      { ...world, stats: result.stats, resources: result.resources },
      choice.actions,
    );
    const scheduled = planConsequences(world, event.id, choice.id, choice.actions);
    return civilization && scheduled.every((item) => Number.isSafeInteger(item.dueTick))
      ? [{ choice, result, civilization, scheduled }]
      : [];
  });
}

function eligible(world: WorldState, event: CatalogEvent) {
  return (
    world.resources.population > 0 &&
    (!event.requiresCause || !!causeFor(world, event.id)) &&
    event.eligible(world) &&
    available(world, event).length >= 2
  );
}

export function validEvents(world: WorldState): boolean {
  const { lastEventTicks, pendingEvent, tick } = world;
  if (
    !isUint32(world.eventRngState) ||
    !lastEventTicks ||
    typeof lastEventTicks !== "object" ||
    Array.isArray(lastEventTicks)
  ) {
    return false;
  }
  const entries = Object.entries(lastEventTicks);
  if (
    entries.some(
      ([id, year]) =>
        !EVENTS.some((event) => event.id === id) ||
        !Number.isSafeInteger(year) ||
        year < 1 ||
        year > tick,
    )
  ) {
    return false;
  }
  if (new Set(entries.map(([, year]) => year)).size !== entries.length) return false;
  if (pendingEvent === null) return true;
  const event = EVENTS.find((item) => item.id === pendingEvent);
  return !!event && lastEventTicks[event.id] === tick && eligible(world, event);
}

// The same draw controls occurrence and the weighted pick, independently of weather.
export function scheduleEvent(
  world: WorldState,
): Pick<WorldState, "eventRngState" | "pendingEvent" | "lastEventTicks"> {
  const { value, state } = draw(world.eventRngState);
  const lastEventTicks = { ...world.lastEventTicks };
  const none = { eventRngState: state, pendingEvent: null, lastEventTicks };
  if (!world.resources.population) return none;
  const { base, afterYears, bonus } = EVENT_TIMING;
  // Keep the original weighted picks. Only previously empty draws can add an offer.
  let fraction = value / base;
  if (value >= base) {
    if (value < 1 - bonus || world.tick <= (world.legacyEventsThrough ?? 0)) return none;
    const last = Math.max(0, ...Object.values(lastEventTicks));
    if (world.tick - last < afterYears) return none;
    fraction = (value - (1 - bonus)) / bonus;
  }
  const candidates = ordered.filter((event) => {
    const last = lastEventTicks[event.id];
    return (last === undefined || world.tick - last >= event.cooldown) && eligible(world, event);
  });
  if (!candidates.length) return none;
  const priority = Math.max(...candidates.map((event) => event.priority));
  const pool = candidates.filter((event) => event.priority === priority);
  let cursor = fraction * pool.reduce((sum, event) => sum + event.weight, 0);
  for (const event of pool) {
    cursor -= event.weight;
    if (cursor < 0) {
      lastEventTicks[event.id] = world.tick;
      return { eventRngState: state, pendingEvent: event.id, lastEventTicks };
    }
  }
  return none;
}

function occurrence(world: WorldState) {
  return `${world.seed}-${world.tick}-${world.pendingEvent}`;
}

export function getPendingEvent(world: WorldState) {
  const event = EVENTS.find((item) => item.id === world.pendingEvent);
  if (!event) return null;
  const { id, category, title, description, significance } = event;
  return {
    eventId: occurrence(world),
    definitionId: id,
    category,
    title,
    description,
    significance,
    cause: causeFor(world, id),
    choices: available(world, event).map(({ choice, result, civilization, scheduled }) => ({
      scheduled,
      id: choice.id,
      title: choice.title,
      prompt: choice.prompt,
      risk: choice.risk,
      civilization: difference(world, civilization),
      effects: Object.entries(result.changes).map(([target, delta]) => ({
        target,
        direction: delta > 0 ? ("increase" as const) : ("decrease" as const),
        ...(delta < 0 && (target === "food" || target === "treasury") ? { cost: -delta } : {}),
      })),
    })),
  };
}

export interface Resolution {
  scheduled: Consequence[];
  legacy?: true;
  eventId: string;
  definitionId: EventId;
  choiceId: string;
  actions: Action["type"][];
  changes: Changes;
  civilization: CivilizationChanges;
}

export function resolveChoice(world: WorldState, eventId: string, choiceId: string) {
  const event = EVENTS.find((item) => item.id === world.pendingEvent);
  if (!event || eventId !== occurrence(world)) return { ok: false, error: "STALE_EVENT" } as const;
  const match = available(world, event).find(({ choice }) => choice.id === choiceId);
  if (!match) return { ok: false, error: "INVALID_CHOICE" } as const;
  const { choice, result, civilization, scheduled } = match;
  const resolution: Resolution = {
    scheduled,
    eventId,
    definitionId: event.id,
    choiceId,
    actions: choice.actions.map((action) => action.type),
    changes: result.changes,
    civilization: difference(world, civilization),
  };
  return {
    ok: true,
    world: {
      ...world,
      ...civilization,
      buildings: [...new Set([...world.buildings, ...buildingsFor(event.id, choiceId)])],
      consequences: afterOffer(world, scheduled),
      stats: result.stats,
      resources: result.resources,
      pendingEvent: null,
      lastEventTicks: { ...world.lastEventTicks },
      revision: world.revision + 1,
    },
    resolution,
  } as const;
}
