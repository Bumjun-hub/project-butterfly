import { beginning, record, type Present, type Timeline } from "./history";
import { branches, forkPoint, type Branch, type Multiverse } from "./branches";
import { isUint32 } from "./random";
import { RULES_VERSION, SCHEMA_VERSION } from "./world";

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

function envelope({ world, year, decision, history }: Timeline) {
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

function replay(
  data: Record<string, unknown>,
  years = MAX_YEARS,
  revisions = MAX_REVISIONS,
): ReadResult {
  if (
    !object(data.world) ||
    data.world.schemaVersion !== SCHEMA_VERSION ||
    data.world.rulesVersion !== RULES_VERSION
  )
    return { ok: false, error: unsupported };
  const { seed, tick, revision } = data.world;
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
  const origin = beginning(seed);
  const history = [...origin.history];
  if (!equal(data.history[0], history[0])) return bad;
  let current: Present = origin;
  // Only names and decision IDs are inputs. Recompute all numeric changes and snapshots.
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
      input.tick === current.world.tick &&
      input.kind === "choice" &&
      object(input.decision) &&
      object(input.decision.resolution)
    ) {
      const { eventId, choiceId } = input.decision.resolution;
      if (typeof eventId !== "string" || typeof choiceId !== "string") return bad;
      next = record(current, { type: "CHOOSE", eventId, choiceId });
    } else {
      if (current.world.tick >= tick) return bad;
      next = record(current, { type: "ADVANCE" });
    }
    if (!next) return bad;
    for (const entry of next.entries) {
      if (!equal(data.history[history.length], entry)) return bad;
      history.push(entry);
    }
    current = next;
  }
  const timeline = {
    world: current.world,
    decision: current.decision,
    year: current.year,
    history,
  };
  return { ok: true, timeline };
}
