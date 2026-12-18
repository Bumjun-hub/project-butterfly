import type { CivilizationAgeId } from "./catalog";
import type { EffectId } from "./civilization";
import type { Impact } from "./consequences";
import { getPendingEvent, type Resolution, scheduleEvent } from "./events";
import type { AnnualBalance } from "./resources";
import { COMMAND_VERSION, executeCommand } from "./simulation";
import { createWorld, type WorldState } from "./world";

export type Decision = { title: string; choice: string; year: number; resolution: Resolution };
function copyBalance(year: AnnualBalance): AnnualBalance {
  return year.work ? { ...year, work: year.work.map((item) => ({ ...item })) } : { ...year };
}
type EventSnapshot = { world: WorldState; year: AnnualBalance };
export type RecordEntry = { tick: number; revision: number } & (
  | { kind: "origin"; seed: number }
  | { kind: "rename"; name: string }
  | {
      kind: "age";
      causeIds?: string[];
      from: CivilizationAgeId;
      to: CivilizationAgeId;
      population: number;
      technology: number;
    }
  | {
      kind: "effect";
      effect: EffectId;
      started: boolean;
      food: number;
      population: number;
      happiness: number;
    }
  | {
      kind: "event";
      eventId: string;
      title: string;
      description: string;
      snapshot: EventSnapshot;
      causeId?: string;
    }
  | { kind: "impact"; impact: Impact }
  | { kind: "choice"; decision: Decision }
  | { kind: "skip"; eventId: string; title: string; manual?: true }
);
export interface Present {
  world: WorldState;
  year: AnnualBalance | null;
  decision: Decision | null;
}
export interface Timeline extends Present {
  /** Elapsed months since the last annual settlement. Omitted in January. */
  month?: number;
  history: readonly RecordEntry[];
}

export function beginning(seed: number): Timeline {
  return {
    world: createWorld(seed),
    year: null,
    decision: null,
    history: [{ kind: "origin", tick: 0, revision: 0, seed }],
  };
}

type Intent =
  | { type: "ADVANCE" }
  | { type: "SKIP_EVENT"; eventId: string }
  | { type: "CHOOSE"; eventId: string; choiceId: string }
  | { type: "RENAME_WORLD"; name: string };

// Single-year steps keep intervening offers visible, including ones that expire unattended.
export function record(current: Present, intent: Intent) {
  const before = current.world;
  const command = intent.type === "ADVANCE" ? { ...intent, ticks: 1 } : intent;
  const result = executeCommand(before, {
    version: COMMAND_VERSION,
    expectedRevision: before.revision,
    ...command,
  });
  if (!result.ok) return null;
  const { world, resolution, lastYear, beforeEvent } = result;
  const stamp = { tick: world.tick, revision: world.revision };
  const entries: RecordEntry[] = [];
  let decision = current.decision;
  if (intent.type === "RENAME_WORLD") {
    entries.push({ ...stamp, kind: "rename", name: world.name });
  } else if (intent.type === "SKIP_EVENT") {
    const offer = getPendingEvent(before);
    if (!offer) return null;
    entries.push({
      ...stamp,
      kind: "skip",
      eventId: offer.eventId,
      title: offer.title,
      manual: true,
    });
  } else if (resolution) {
    const offer = getPendingEvent(before);
    const choice = offer?.choices.find((item) => item.id === resolution.choiceId);
    if (!offer || !choice) return null;
    decision = { title: offer.title, choice: choice.title, year: world.tick, resolution };
    entries.push({ ...stamp, kind: "choice", decision });
  } else if (lastYear) {
    const expired = getPendingEvent(before);
    if (expired)
      entries.push({
        kind: "skip",
        eventId: expired.eventId,
        title: expired.title,
        tick: before.tick,
        revision: world.revision,
      });
    for (const impact of result.impacts ?? []) entries.push({ ...stamp, kind: "impact", impact });
    if (before.age !== world.age) {
      const causeIds = (result.impacts ?? []).filter((i) => i.enabledAge).map((i) => i.source.id);
      entries.push({
        ...stamp,
        kind: "age",
        ...(causeIds.length ? { causeIds } : {}),
        from: before.age,
        to: world.age,
        population: world.resources.population,
        technology: world.stats.technology,
      });
    }
    const ids = new Set([
      ...Object.keys(before.effects),
      ...Object.keys(world.effects),
    ] as EffectId[]);
    for (const effect of [...ids].sort()) {
      const started = world.effects[effect] !== undefined;
      if (started === (before.effects[effect] !== undefined)) continue;
      entries.push({
        ...stamp,
        kind: "effect",
        effect,
        started,
        food: world.resources.food,
        population: world.resources.population,
        happiness: world.stats.happiness,
      });
    }
    if (beforeEvent) {
      const offer = getPendingEvent(world);
      if (!offer) return null;
      entries.push({
        ...stamp,
        kind: "event",
        eventId: offer.eventId,
        title: offer.title,
        description: offer.description,
        ...(offer.cause ? { causeId: offer.cause.id } : {}),
        snapshot: { world: beforeEvent, year: copyBalance(lastYear) },
      });
    }
  }
  return { world, year: lastYear ?? current.year, decision, entries };
}

export function rewind(history: readonly RecordEntry[], eventId: string): Timeline | null {
  const index = history.findIndex((entry) => entry.kind === "event" && entry.eventId === eventId);
  if (index < 0) return null;
  // Detach the entire retained prefix before exposing it as a new playable timeline.
  const prefix: RecordEntry[] = JSON.parse(JSON.stringify(history.slice(0, index + 1)));
  const event = prefix[index];
  if (event?.kind !== "event") return null;
  const { world: before, year } = event.snapshot;
  const world = {
    ...before,
    ...scheduleEvent(before),
    stats: { ...before.stats },
    resources: { ...before.resources },
    traits: [...before.traits],
    buildings: [...before.buildings],
    effects: { ...before.effects },
    consequences: before.consequences.map((item) => ({ ...item })),
  };
  if (getPendingEvent(world)?.eventId !== eventId) return null;
  const previous = prefix.findLast((entry) => entry.kind === "choice");
  return {
    world,
    year: copyBalance(year),
    decision: previous?.kind === "choice" ? previous.decision : null,
    history: prefix,
  };
}
