import { useState, useMemo } from "react";
import {
  causeGraph,
  CONSEQUENCES,
  earliestRewind,
  encodeSave,
  MAX_SAVE_BYTES,
  type RecordEntry,
} from "@/engine";
import { CIVILIZATION_AGES } from "@/engine/catalog";
import { EFFECTS } from "@/engine/civilization";
import { ImpactResult, Outcome } from "./Outcome";
import { Causality } from "./Causality";
import type { GameSession } from "./session";
import { Icon } from "./Icon";
import "./archive.css";

type Action = Extract<RecordEntry, { kind: "skip" | "choice" }>;
function Entry({
  entry,
  actions,
  boundary,
  game,
  trace,
}: {
  trace: (id: string) => void;
  entry: RecordEntry;
  actions: Map<string, Action>;
  boundary: number;
  game: GameSession;
}) {
  const [confirm, setConfirm] = useState(false);
  switch (entry.kind) {
    case "origin":
      return (
        <>
          <strong>첫 정착지 건설</strong>
          <p>시드 {entry.seed}에서 문명이 시작됐어요.</p>
        </>
      );
    case "rename":
      return <strong>세계 이름을 ‘{entry.name}’로 변경</strong>;
    case "effect":
      return (
        <>
          <strong>
            {EFFECTS[entry.effect].name} {entry.started ? "발생" : "종료"}
          </strong>
          <p>
            {entry.effect === "scarcity"
              ? `인구 ${entry.population}명 · 비축 식량 ${entry.food}`
              : entry.effect === "unrest"
                ? `민심 ${entry.happiness}`
                : "적용 기간 만료"}
          </p>
        </>
      );
    case "age":
      return (
        <>
          <strong>{CIVILIZATION_AGES.find((age) => age.id === entry.to)?.label} 진입</strong>
          <p>
            발전 조건 충족 · 인구 {entry.population}명 · 기술 {entry.technology}
          </p>
          {entry.causeIds?.map((id, i) => (
            <button type="button" key={id} className="archive-action" onClick={() => trace(id)}>
              시대 전환에 기여한 선택 {i + 1}
            </button>
          ))}
        </>
      );
    case "impact":
      return (
        <>
          <ImpactResult impact={entry.impact} />
          <button
            type="button"
            className="archive-action"
            onClick={() => trace(entry.impact.source.id)}
          >
            {entry.impact.source.sourceTick}년 선택 추적
          </button>
        </>
      );
    case "event": {
      const causeId = entry.causeId;
      const outcome = actions.get(entry.eventId);
      const { population, food, treasury } = entry.snapshot.world.resources;
      return (
        <>
          <strong>{entry.title}</strong>
          <p>{entry.description}</p>
          {causeId && (
            <button type="button" className="archive-action" onClick={() => trace(causeId)}>
              이 사건의 원인 보기
            </button>
          )}
          {outcome?.kind === "choice" ? (
            <>
              <div className="chosen">{outcome.decision.choice}</div>
              <Outcome resolution={outcome.decision.resolution} />
              {outcome.decision.resolution.scheduled.map((s) => (
                <button
                  type="button"
                  className="archive-action"
                  key={s.id}
                  onClick={() => trace(s.id)}
                >
                  {s.dueTick}년 · {CONSEQUENCES[s.kind].title} →
                </button>
              ))}
            </>
          ) : (
            <p className="chosen">{outcome ? "개입하지 않음" : "결정 대기 중"}</p>
          )}
          {!confirm && (
            <button
              className="archive-action fork-action"
              type="button"
              onClick={() => game.fork(entry.eventId)}
            >
              <Icon name="branch" size={16} />
              평행세계 만들기
            </button>
          )}
          {outcome && entry.tick < boundary ? (
            <p>기존 분기점 보존을 위해 새 평행세계에서만 돌아갈 수 있어요.</p>
          ) : outcome ? (
            confirm ? (
              <div className="rewind-note">
                <p>
                  {entry.tick}년 선택 직전 · 인구 {population}명 · 식량 {food} · 재정 {treasury}
                </p>
                <p>이 선택과 이후 기록이 사라져요. 저장한 세계는 유지돼요.</p>
                <button
                  type="button"
                  className="archive-action"
                  onClick={() => game.restore(entry.eventId)}
                >
                  이 시점 복원
                </button>
                <button type="button" className="archive-action" onClick={() => setConfirm(false)}>
                  취소
                </button>
              </div>
            ) : (
              <button className="archive-action" type="button" onClick={() => setConfirm(true)}>
                <Icon name="history" size={15} />
                사건으로 돌아가기
              </button>
            )
          ) : (
            <button type="button" className="archive-action" onClick={() => game.open("event")}>
              선택하기 <Icon name="arrow" size={15} />
            </button>
          )}
        </>
      );
    }
    default:
      return null;
  }
}

export function History({ game }: { game: GameSession }) {
  const [limit, setLimit] = useState(12);
  const [selected, select] = useState<string | null>(null);
  const graph = useMemo(() => causeGraph(game.history), [game.history]);
  const latest = [...graph.keys()].at(-1);
  if (selected)
    return <Causality graph={graph} selected={selected} tick={game.world.tick} select={select} />;
  const boundary = earliestRewind(game);
  const actions = new Map<string, Action>();
  const records: RecordEntry[] = [];
  for (const entry of game.history) {
    if (entry.kind === "choice") actions.set(entry.decision.resolution.eventId, entry);
    else if (entry.kind === "skip") actions.set(entry.eventId, entry);
    else records.push(entry);
  }
  return (
    <div className="chronicle">
      <p>
        {game.world.name} · 사건 {actions.size + (game.world.pendingEvent ? 1 : 0)}건
      </p>
      {latest ? (
        <button type="button" className="archive-action" onClick={() => select(latest)}>
          나비효과 {graph.size}건 보기 →
        </button>
      ) : (
        <p>시간이 지나 결과가 나타나는 선택을 하면 여기서 나비효과를 볼 수 있어요.</p>
      )}
      {game.others.length > 0 && (
        <button type="button" className="subtle" onClick={() => game.open("branches")}>
          평행세계 비교 및 전환 <Icon name="arrow" size={15} />
        </button>
      )}
      <ol>
        {records
          .slice(-limit)
          .reverse()
          .map((entry) => (
            <li
              key={
                entry.kind === "impact"
                  ? entry.impact.source.id
                  : `${entry.revision}-${entry.kind}${entry.kind === "effect" ? entry.effect : ""}`
              }
            >
              <div className="year-label">{entry.tick}년</div>
              <Entry
                entry={entry}
                actions={actions}
                boundary={boundary}
                game={game}
                trace={select}
              />
            </li>
          ))}
      </ol>
      {records.length > limit && (
        <button type="button" className="subtle" onClick={() => setLimit(limit + 12)}>
          이전 기록 더 보기
        </button>
      )}
    </div>
  );
}

const slots = [1, 2, 3];
function slotKey(slot: number) {
  return `project-butterfly.slot.${slot}`;
}
function readSlots() {
  return slots.map((slot) => {
    try {
      return localStorage.getItem(slotKey(slot));
    } catch {
      return undefined;
    }
  });
}
function preview(text: string) {
  try {
    const data = JSON.parse(text);
    const multiple = Array.isArray(data?.branches);
    const world = multiple ? data.branches[data.activeId]?.world : data?.world;
    if (
      typeof world?.name === "string" &&
      world.name.length <= 80 &&
      Number.isSafeInteger(world.tick) &&
      Number.isSafeInteger(world.seed)
    ) {
      const month = (multiple ? data.branches[data.activeId]?.month : data.month) ?? 0;
      const summary = `${world.name} · ${world.tick}년${month && Number.isInteger(month) ? ` ${month + 1}월` : ""} · 시드 ${world.seed}`;
      return multiple ? `${summary} · 세계 ${data.branches.length}개` : summary;
    }
  } catch {
    /* Full validation runs on load. */
  }
  return "저장 정보를 읽을 수 없어요.";
}
type Request = { kind: "load"; text: string } | { kind: "overwrite"; slot: number };
export function Storage({ game }: { game: GameSession }) {
  const [saved, setSaved] = useState(readSlots);
  const [request, setRequest] = useState<Request | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  function prepare(next: Request | null) {
    setError(null);
    setNotice("");
    setRequest(next);
  }
  function save(slot?: number) {
    prepare(null);
    try {
      const text = encodeSave(game);
      const blob = new Blob([text], { type: "application/json" });
      if (blob.size > MAX_SAVE_BYTES) throw new RangeError("파일이 32MB를 넘어요.");
      if (slot === undefined) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `butterfly-${game.world.seed}-${game.world.tick}.json`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
      }
      if (localStorage.getItem(slotKey(slot)) !== saved[slot - 1]) {
        setSaved(readSlots());
        setError("다른 창에서 저장 내용이 바뀌었어요. 다시 확인해 주세요.");
        return;
      }
      localStorage.setItem(slotKey(slot), text);
      setSaved(readSlots());
      setNotice(`${slot}번 슬롯에 저장했어요.`);
    } catch (reason) {
      setError(
        reason instanceof RangeError
          ? reason.message
          : "브라우저 저장 공간이 부족하거나 차단됐어요. JSON 파일로 저장해 주세요.",
      );
    }
  }
  async function importFile(file: File) {
    prepare(null);
    if (!file.name.toLowerCase().endsWith(".json") || file.size > MAX_SAVE_BYTES) {
      setError("32MB 이하의 JSON 파일을 선택해 주세요.");
      return;
    }
    setBusy(true);
    try {
      setRequest({ kind: "load", text: await file.text() });
    } catch {
      setError("파일을 읽을 수 없어요.");
    } finally {
      setBusy(false);
    }
  }
  function confirm() {
    if (!request) return;
    if (request.kind === "overwrite") save(request.slot);
    else {
      const message = game.load(request.text);
      if (message) {
        setRequest(null);
        setError(message);
      }
    }
  }
  return (
    <div className="storage">
      <p>
        현재 세계 · {game.world.name} · 시드 {game.world.seed}
      </p>
      {game.others.length > 0 && (
        <p>모든 세계 {game.others.length + 1}개와 현재 위치를 함께 저장해요.</p>
      )}
      {error && <p role="alert">{error}</p>}
      {notice && (
        <p role="status" className="positive">
          {notice}
        </p>
      )}
      {request ? (
        <div className="confirm-load">
          <h3>
            {request.kind === "load"
              ? preview(request.text)
              : `${request.slot}번 슬롯에 덮어쓸까요?`}
          </h3>
          <p>
            {request.kind === "load"
              ? "불러오면 저장하지 않은 모든 평행세계가 사라져요."
              : "이 슬롯의 이전 기록이 현재 세계로 교체돼요."}
          </p>
          <button type="button" className="primary" onClick={confirm}>
            {request.kind === "load" ? "이 세계 불러오기" : "덮어쓰기"}
          </button>
          <button type="button" className="subtle" onClick={() => prepare(null)}>
            취소
          </button>
        </div>
      ) : (
        <>
          <h3>이 브라우저에 저장</h3>
          {saved.includes(undefined) && (
            <p role="alert">브라우저 저장 공간에 접근할 수 없어요. JSON 파일로 저장해 주세요.</p>
          )}
          {slots.map((slot) => {
            const text = saved[slot - 1];
            return (
              <div key={slot} className="save-slot">
                <div>
                  <strong>슬롯 {slot}</strong>
                  <p>
                    {text === undefined ? "사용 불가" : text === null ? "비어 있음" : preview(text)}
                  </p>
                </div>
                <button
                  type="button"
                  className="archive-action"
                  disabled={busy || text === undefined}
                  aria-label={`${slot}번 슬롯 저장`}
                  onClick={() =>
                    text === null ? save(slot) : prepare({ kind: "overwrite", slot })
                  }
                >
                  저장
                </button>
                {text !== undefined && text !== null && (
                  <button
                    type="button"
                    className="archive-action"
                    disabled={busy}
                    aria-label={`${slot}번 슬롯 불러오기`}
                    onClick={() => prepare({ kind: "load", text })}
                  >
                    불러오기
                  </button>
                )}
              </div>
            );
          })}
          <h3>JSON 파일</h3>
          <div className="file-actions">
            <button type="button" className="archive-action" disabled={busy} onClick={() => save()}>
              파일로 저장
            </button>
            <label className="archive-action">
              파일 불러오기
              <input
                type="file"
                accept=".json,application/json"
                disabled={busy}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void importFile(file);
                }}
              />
            </label>
          </div>
          <p>
            {busy
              ? "파일을 읽고 있어요."
              : "자동 저장되지 않아요. 다른 기기에서는 저장 파일을 불러오세요."}
          </p>
        </>
      )}
    </div>
  );
}
