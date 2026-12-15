import { CORE_STATS, RESOURCES } from "./catalog";
import type { Consequence } from "./consequences";
import { rewind, type Timeline, type RecordEntry } from "./history";

type ForkPoint = { parentId: number; eventId: string; tick: number; title: string };
export interface Branch extends Timeline {
  readonly id: number;
  readonly forkPoint: ForkPoint | null;
}
export interface Multiverse extends Branch {
  readonly others: readonly Branch[];
}

export function root(timeline: Timeline): Multiverse {
  return { ...timeline, id: 0, forkPoint: null, others: [] };
}

// Keep the active timeline in one place. Only plain data goes into inactive branches.
function branch({ id, forkPoint, world, decision, year, history, month }: Branch): Branch {
  return { id, forkPoint, world, decision, year, history, ...(month ? { month } : {}) };
}

export function branches(current: Multiverse): Branch[] {
  return [...current.others, branch(current)].sort((a, b) => a.id - b.id);
}

export function checkout(current: Multiverse, id: number): Multiverse | null {
  const target = current.others.find((item) => item.id === id);
  if (!target) return null;
  // A timer or decision issued before switching away must not match after switching back.
  return {
    ...target,
    world: { ...target.world },
    others: branches(current).filter((item) => item.id !== id),
  };
}

type EventRecord = Extract<RecordEntry, { kind: "event" }>;
export function forkPoint(parent: Branch, event: EventRecord): ForkPoint {
  return { parentId: parent.id, eventId: event.eventId, tick: event.tick, title: event.title };
}

export function fork(current: Multiverse, eventId: string): Multiverse | null {
  const event = current.history.find(
    (entry) => entry.kind === "event" && entry.eventId === eventId,
  );
  if (event?.kind !== "event") return null;
  const all = branches(current);
  let source: Branch = current;
  // A point in inherited history belongs to the ancestor that was active then.
  while (source.forkPoint && source.forkPoint.tick > event.tick) {
    const parent = all[source.forkPoint.parentId];
    if (!parent || parent.id >= source.id) return null;
    source = parent;
  }
  const child = rewind(source.history, eventId);
  if (!child) return null;
  return { ...child, id: all.length, forkPoint: forkPoint(source, event), others: all };
}

// Rewinding past a fork would remove evidence of the link from the parent or child.
export function earliestRewind(current: Multiverse) {
  let tick = current.forkPoint?.tick ?? 0;
  for (const { forkPoint: point } of current.others) {
    if (point?.parentId === current.id) tick = Math.max(tick, point.tick);
  }
  return tick;
}

export function restoreBranch(current: Multiverse, eventId: string): Timeline | null {
  const restored = rewind(current.history, eventId);
  return restored && restored.world.tick >= earliestRewind(current) ? restored : null;
}

type Milestone =
  | Extract<RecordEntry, { kind: "age" | "effect" | "impact" }>
  | {
      kind: "event";
      title: string;
      eventId: string;
      outcome: string;
      choiceId: string | null;
      cause: Consequence | undefined;
    };

function milestones(history: Timeline["history"]) {
  const years = new Map<number, Milestone[]>();
  const events = new Map<string, Extract<Milestone, { kind: "event" }>>();
  for (const entry of history) {
    if (entry.kind === "choice" || entry.kind === "skip") {
      const event = events.get(
        entry.kind === "choice" ? entry.decision.resolution.eventId : entry.eventId,
      );
      if (event) {
        event.outcome = entry.kind === "choice" ? entry.decision.choice : "개입하지 않음";
        event.choiceId = entry.kind === "choice" ? entry.decision.resolution.choiceId : null;
      }
    } else if (
      entry.kind === "event" ||
      entry.kind === "age" ||
      entry.kind === "effect" ||
      entry.kind === "impact"
    ) {
      const items = years.get(entry.tick) ?? [];
      if (entry.kind === "event") {
        const event = {
          kind: "event" as const,
          eventId: entry.eventId,
          cause: entry.snapshot.world.consequences.find((source) => source.id === entry.causeId),
          title: entry.title,
          outcome: "결정 대기 중",
          choiceId: null,
        };
        events.set(entry.eventId, event);
        items.push(event);
      } else items.push(entry);
      years.set(entry.tick, items);
    }
  }
  return years;
}

function sameMilestone(a: Milestone, b: Milestone | undefined) {
  if (a.kind === "impact" && b?.kind === "impact")
    return JSON.stringify(a.impact) === JSON.stringify(b.impact);
  if (a.kind === "event" && b?.kind === "event")
    return (
      a.eventId === b.eventId &&
      a.outcome === b.outcome &&
      a.choiceId === b.choiceId &&
      a.cause?.id === b.cause?.id
    );
  if (a.kind === "age" && b?.kind === "age") return a.to === b.to;
  return (
    a.kind === "effect" && b?.kind === "effect" && a.effect === b.effect && a.started === b.started
  );
}

function changesInHistory(current: Branch, other: Branch) {
  const a = milestones(current.history),
    b = milestones(other.history);
  const ticks = new Set([...a.keys(), ...b.keys()]);
  return [...ticks]
    .sort((x, y) => x - y)
    .flatMap((tick) => {
      const left = a.get(tick) ?? [],
        right = b.get(tick) ?? [];
      if (left.length === right.length && left.every((item, i) => sameMilestone(item, right[i])))
        return [];
      return [{ tick, current: left, other: right }];
    });
}

export function diff(current: Branch, other: Branch) {
  const a = current.world,
    b = other.world;
  const stats = CORE_STATS.map(({ id, label }) => ({
    id,
    label,
    current: a.stats[id],
    other: b.stats[id],
    delta: a.stats[id] - b.stats[id],
  }));
  const resources = RESOURCES.map(({ id, label }) => ({
    id,
    label,
    current: a.resources[id],
    other: b.resources[id],
    delta: a.resources[id] - b.resources[id],
  }));
  const traits = {
    common: a.traits.filter((trait) => b.traits.includes(trait)),
    current: a.traits.filter((trait) => !b.traits.includes(trait)),
    other: b.traits.filter((trait) => !a.traits.includes(trait)),
  };
  return { stats, resources, traits, history: changesInHistory(current, other) };
}
