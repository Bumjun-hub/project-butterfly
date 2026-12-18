import { beginning, record, type Present, type Timeline } from "./history";
import { branches, forkPoint, type Branch, type Multiverse } from "./branches";
import { isUint32 } from "./random";
import { RULES_VERSION, SCHEMA_VERSION, type WorldState } from "./world";

const FORMAT = "project-butterfly";
export const SAVE_VERSION = 2;
// Bound work on untrusted files before replaying any ticks.
export const MAX_SAVE_BYTES = 32 * 1024 * 1024;
const MAX_YEARS = 100_000;
const MAX_REVISIONS = 200_000;
const invalid = "저장 내용이 손상됐거나 게임 기록과 일치하지 않아요.";
const unsupported = "지원하지 않는 저장 형식 또는 게임 규칙 버전이에요.";
const limit = "저장 범위는 모든 세계를 합쳐 10만 년, 명령 20만 회, 파일 32MB까지예요.";
type ReadResult<T = Timeline> = { ok: true; timeline: T } | { ok: false; error: string };
const bad = { ok: false, error: invalid } as const;

function envelope({ world, year, decision, history, month }: Timeline) {
  return {
    format: FORMAT,
    version: 1,
    worldId: world.seed,
    timelineId: "root",
    parent: null,
    fork: null,
    world,
    year,
    decision,
    history,
    ...(month ? { month } : {}),
  };
}

function archive(timeline: Timeline | Multiverse) {
  if ("others" in timeline && timeline.others.length)
    return {
      format: FORMAT,
      version: SAVE_VERSION,
      activeId: timeline.id,
      branches: branches(timeline),
    };
  return envelope(timeline);
}

export function encodeSave(timeline: Timeline | Multiverse) {
  const data = archive(timeline);
  const worlds = "branches" in data ? data.branches : [timeline];
  if (
    worlds.reduce((n, b) => n + b.world.tick, 0) > MAX_YEARS ||
    worlds.reduce((n, b) => n + b.world.revision, 0) > MAX_REVISIONS
  )
    throw new RangeError(limit);
  const text = JSON.stringify(data);
  if (text.length > MAX_SAVE_BYTES) throw new RangeError(limit);
  return text;
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Descend only along the trusted engine output. Key order is irrelevant, unknown fields are rejected.
function equal(actual: unknown, expected: unknown): boolean {
  if (expected === actual) return true;
  if (Array.isArray(expected))
    return (
      Array.isArray(actual) &&
      actual.length === expected.length &&
      expected.every((item, i) => equal(actual[i], item))
    );
  if (!object(actual) || !object(expected)) return false;
  const keys = Object.keys(expected);
  return (
    keys.length === Object.keys(actual).length &&
    keys.every((key) => Object.hasOwn(actual, key) && equal(actual[key], expected[key]))
  );
}

export function decodeSave(text: string): ReadResult<Timeline | Multiverse> {
  if (text.length > MAX_SAVE_BYTES) return { ok: false, error: limit };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "JSON 저장 파일을 읽을 수 없어요." };
  }
  if (!object(data) || data.format !== FORMAT) return { ok: false, error: unsupported };
  if (data.version === 1) {
    const result = replay(data);
    if (!result.ok) return result;
    return equal(data, envelope(result.timeline)) ? result : bad;
  }
  if (data.version !== SAVE_VERSION) return { ok: false, error: unsupported };
  const { activeId, branches: items } = data;
  if (
    !Array.isArray(items) ||
    items.length < 2 ||
    typeof activeId !== "number" ||
    !Number.isSafeInteger(activeId) ||
    activeId < 0 ||
    activeId >= items.length
  )
    return bad;
  const verified: Branch[] = [];
  let years = MAX_YEARS,
    revisions = MAX_REVISIONS;
  for (const item of items) {
    if (!object(item) || item.id !== verified.length) return bad;
    const result = replay(item, years, revisions);
    if (!result.ok) return result;
    const { timeline } = result;
    years -= timeline.world.tick;
    revisions -= timeline.world.revision;
    let point: Branch["forkPoint"] = null;
    if (verified.length) {
      const input = item.forkPoint;
      if (
        !object(input) ||
        typeof input.parentId !== "number" ||
        !Number.isSafeInteger(input.parentId)
      )
        return bad;
      // Only earlier, already replayed timelines can be parents.
      const parent = verified[input.parentId];
      if (!parent) return bad;
      const index = timeline.history.findIndex(
        (e) => e.kind === "event" && e.eventId === input.eventId,
      );
      const event = timeline.history[index];
      if (event?.kind !== "event" || event.tick < (parent.forkPoint?.tick ?? 0)) return bad;
      if (!equal(timeline.history.slice(0, index + 1), parent.history.slice(0, index + 1)))
        return bad;
      point = forkPoint(parent, event);
    }
    verified.push({ id: verified.length, forkPoint: point, ...timeline });
  }
  const selected = verified[activeId];
  if (!selected) return bad;
  const timeline = { ...selected, others: verified.filter((b) => b.id !== activeId) };
  return equal(data, archive(timeline)) ? { ok: true, timeline } : bad;
}

// Upgrade only parsed input. The full normalized archive must still match replay.
function upgradeWorld(world: unknown) {
  if (
    !object(world) ||
    world.schemaVersion !== 3 ||
    world.rulesVersion !== 4 ||
    "consequences" in world
  )
    return false;
  Object.assign(world, {
    schemaVersion: 4,
    rulesVersion: 5,
    consequences: [],
  });
  return true;
}
function upgradeDecision(value: unknown) {
  if (
    !object(value) ||
    !object(value.resolution) ||
    "legacy" in value.resolution ||
    "scheduled" in value.resolution
  )
    return false;
  Object.assign(value.resolution, { legacy: true, scheduled: [] });
  return true;
}
function upgradeTimeline(data: Record<string, unknown>) {
  if (!upgradeWorld(data.world) || !Array.isArray(data.history)) return false;
  if (data.decision !== null && !upgradeDecision(data.decision)) return false;
  return data.history.every((entry: unknown) => {
    if (!object(entry) || entry.kind === "impact" || "causeId" in entry || "manual" in entry)
      return false;
    if (entry.kind === "event") return object(entry.snapshot) && upgradeWorld(entry.snapshot.world);
    if (entry.kind === "choice") return upgradeDecision(entry.decision);
    return true;
  });
}

// Add only fields absent from v5, deriving every building from verified decisions.
function upgradeBuildings(raw: unknown, generated: WorldState) {
  if (
    !object(raw) ||
    raw.schemaVersion !== 4 ||
    raw.rulesVersion !== 5 ||
    "buildings" in raw ||
    "legacyThrough" in raw
  )
    return false;
  Object.assign(raw, {
    schemaVersion: SCHEMA_VERSION,
    rulesVersion: 6,
    buildings: generated.buildings,
    ...(generated.legacyThrough ? { legacyThrough: generated.legacyThrough } : {}),
  });
  return true;
}

function upgradeEventTiming(raw: unknown, generated: WorldState) {
  if (
    !object(raw) ||
    raw.schemaVersion !== SCHEMA_VERSION ||
    raw.rulesVersion !== 6 ||
    "legacyEventsThrough" in raw
  )
    return false;
  raw.rulesVersion = RULES_VERSION;
  if (generated.tick) raw.legacyEventsThrough = generated.tick;
  return true;
}

// Preserve pre-v6 settlement and tag each snapshot at its own rewind boundary.
function advanceLegacy(current: Present) {
  const { buildings } = current.world;
  const next = record(
    { ...current, world: { ...current.world, buildings: [] } },
    { type: "ADVANCE" },
  );
  if (!next) return null;
  const restore = (world: WorldState): WorldState => ({
    ...world,
    buildings: [...buildings],
    legacyThrough: world.tick,
  });
  next.world = restore(next.world);
  for (const entry of next.entries)
    if (entry.kind === "event") entry.snapshot.world = restore(entry.snapshot.world);
  return next;
}

function replay(
  data: Record<string, unknown>,
  years = MAX_YEARS,
  revisions = MAX_REVISIONS,
): ReadResult {
  if (
    object(data.world) &&
    data.world.schemaVersion === 3 &&
    data.world.rulesVersion === 4 &&
    !upgradeTimeline(data)
  )
    return bad;
  if (!object(data.world)) return bad;
  const upgrading = data.world.schemaVersion === 4 && data.world.rulesVersion === 5;
  const oldTiming =
    upgrading || (data.world.schemaVersion === SCHEMA_VERSION && data.world.rulesVersion === 6);
  if (
    !oldTiming &&
    (data.world.schemaVersion !== SCHEMA_VERSION || data.world.rulesVersion !== RULES_VERSION)
  )
    return { ok: false, error: unsupported };
  const { seed, tick, revision } = data.world;
  const month = data.month ?? 0;
  if (typeof month !== "number" || !Number.isInteger(month) || month < 0 || month >= 12) return bad;
  if (
    typeof seed !== "number" ||
    !isUint32(seed) ||
    typeof tick !== "number" ||
    !Number.isSafeInteger(tick) ||
    tick < 0 ||
    typeof revision !== "number" ||
    !Number.isSafeInteger(revision) ||
    revision < tick ||
    !Array.isArray(data.history)
  )
    return bad;
  if (tick > years || revision > revisions) return { ok: false, error: limit };
  const legacyThrough = upgrading ? tick : (data.world.legacyThrough ?? 0);
  if (
    typeof legacyThrough !== "number" ||
    !Number.isSafeInteger(legacyThrough) ||
    legacyThrough < 0 ||
    legacyThrough > tick
  )
    return bad;
  const timingThrough = oldTiming ? tick : (data.world.legacyEventsThrough ?? 0);
  if (
    typeof timingThrough !== "number" ||
    !Number.isSafeInteger(timingThrough) ||
    timingThrough < legacyThrough ||
    timingThrough > tick
  )
    return bad;
  const origin = beginning(seed);
  const history = [...origin.history];
  if (!equal(data.history[0], history[0])) return bad;
  let current: Present = timingThrough
    ? { ...origin, world: { ...origin.world, legacyEventsThrough: timingThrough } }
    : origin;
  let modernDecisionSeen = false;
  // Replay renames, decisions and explicit skips. An automatic expiry belongs to ADVANCE.
  for (let i = 0; i < revision; i++) {
    const input: unknown = data.history[history.length];
    let next: ReturnType<typeof record>;
    if (
      object(input) &&
      input.tick === current.world.tick &&
      input.kind === "rename" &&
      typeof input.name === "string"
    ) {
      next = record(current, { type: "RENAME_WORLD", name: input.name });
    } else if (
      object(input) &&
      input.kind === "skip" &&
      input.manual === true &&
      typeof input.eventId === "string"
    ) {
      next = record(current, { type: "SKIP_EVENT", eventId: input.eventId });
    } else if (
      object(input) &&
      input.tick === current.world.tick &&
      input.kind === "choice" &&
      object(input.decision) &&
      object(input.decision.resolution)
    ) {
      const { eventId, choiceId } = input.decision.resolution;
      if (typeof eventId !== "string" || typeof choiceId !== "string") return bad;
      next = record(current, { type: "CHOOSE", eventId, choiceId });
      if (input.decision.resolution.legacy === true) {
        if (modernDecisionSeen || !next?.decision) return bad;
        // Pre-v5 choices never started delayed effects. The fresh choice entry
        // and the current decision share this resolution.
        next.world = { ...next.world, consequences: [] };
        next.decision.resolution.scheduled = [];
        next.decision.resolution.legacy = true;
      } else modernDecisionSeen = true;
    } else {
      if (current.world.tick >= tick) return bad;
      next =
        current.world.tick < legacyThrough
          ? advanceLegacy(current)
          : record(current, { type: "ADVANCE" });
    }
    if (!next) return bad;
    for (const entry of next.entries) {
      const raw: unknown = data.history[history.length];
      if (
        oldTiming &&
        entry.kind === "event" &&
        (!object(raw) ||
          !object(raw.snapshot) ||
          (upgrading && !upgradeBuildings(raw.snapshot.world, entry.snapshot.world)) ||
          !upgradeEventTiming(raw.snapshot.world, entry.snapshot.world))
      )
        return bad;
      if (!equal(raw, entry)) return bad;
      history.push(entry);
    }
    current = next;
  }
  if (upgrading && !upgradeBuildings(data.world, current.world)) return bad;
  if (oldTiming && !upgradeEventTiming(data.world, current.world)) return bad;
  const timeline = {
    world: current.world,
    ...(month ? { month } : {}),
    decision: current.decision,
    year: current.year,
    history,
  };
  return { ok: true, timeline };
}
