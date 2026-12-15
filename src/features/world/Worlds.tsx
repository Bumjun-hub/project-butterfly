import { useMemo, useState } from "react";
import { type Branch, branches, diff, CONSEQUENCES } from "@/engine";
import { ImpactResult } from "./Outcome";
import { CIVILIZATION_AGES } from "@/engine/catalog";
import { EFFECTS, TRAITS } from "@/engine/civilization";
import { Icon } from "./Icon";
import type { GameSession } from "./session";
import "./worlds.css";

const nameOf = (id: number) => (id === 0 ? "원본" : `분기 ${id}`);
const ageOf = (id: string) => CIVILIZATION_AGES.find((item) => item.id === id)?.label;
type Difference = ReturnType<typeof diff>;

function Markers({
  items,
  future,
}: {
  items: Difference["history"][number]["current"];
  future: boolean;
}) {
  if (!items.length) return <span>{future ? "아직 도달하지 않음" : "기록 없음"}</span>;
  return (
    <>
      {items.map((item) => {
        if (item.kind === "event")
          return (
            <div key={item.eventId}>
              <strong>{item.title}</strong>
              {item.cause && (
                <span>
                  {item.cause.sourceTick}년 선택 · {CONSEQUENCES[item.cause.kind].title}
                </span>
              )}
              <span>{item.outcome}</span>
            </div>
          );
        if (item.kind === "impact")
          return (
            <div key={item.impact.source.id}>
              <span>{item.impact.source.sourceTick}년 선택</span>
              <ImpactResult impact={item.impact} />
            </div>
          );
        if (item.kind === "age") return <div key="age">{ageOf(item.to)} 진입</div>;
        return (
          <div key={item.effect}>
            {EFFECTS[item.effect].name} {item.started ? "발생" : "종료"}
          </div>
        );
      })}
    </>
  );
}

function Numbers({
  rows,
  bars = false,
}: {
  rows: Difference["stats"] | Difference["resources"];
  bars?: boolean;
}) {
  return (
    <tbody>
      {rows.map((row) => (
        <tr key={row.id}>
          <th scope="row">{row.label}</th>
          <td>
            {row.current.toLocaleString("ko-KR")}
            {bars && <i style={{ width: `${row.current}%` }} />}
          </td>
          <td>
            {row.other.toLocaleString("ko-KR")}
            {bars && <i style={{ width: `${row.other}%` }} />}
          </td>
          <td className={row.delta > 0 ? "positive" : row.delta < 0 ? "negative" : "same"}>
            {row.delta > 0 ? "+" : ""}
            {row.delta.toLocaleString("ko-KR")}
          </td>
        </tr>
      ))}
    </tbody>
  );
}

function Comparison({ game, other }: { game: GameSession; other: Branch }) {
  const [limit, setLimit] = useState(5);
  const { history, stats, resources, traits } = useMemo(() => diff(game, other), [game, other]);
  const left = nameOf(game.id),
    right = nameOf(other.id);
  const fork = other.forkPoint;
  const traitList = (ids: Difference["traits"]["common"]) =>
    ids.map((id) => TRAITS[id].name).join(" · ") || "없음";
  return (
    <section className="comparison" aria-label="세계 비교">
      <div className="comparison-head">
        <div>
          <strong>
            {left} <span>↔</span> {right}
          </strong>
          <p>
            {fork
              ? `${nameOf(fork.parentId)}에서 ${fork.tick}년 ‘${fork.title}’에 분기`
              : "처음 시작한 세계"}
          </p>
        </div>
        <button type="button" className="archive-action" onClick={() => game.checkout(other.id)}>
          {right} 전환 <Icon name="arrow" size={15} />
        </button>
      </div>
      <div className="pair identities">
        {[game, other].map((branch) => (
          <div key={branch.id}>
            <small>
              {nameOf(branch.id)} · {branch.world.tick}년 {(branch.month ?? 0) + 1}월
            </small>
            <strong>{branch.world.name}</strong>
            <span>{ageOf(branch.world.age)}</span>
          </div>
        ))}
      </div>
      {(game.world.tick !== other.world.tick || game.month !== (other.month ?? 0)) && (
        <p className="time-gap">진행 연도가 달라요. 각 세계의 마지막 상태를 비교해요.</p>
      )}
      <h3>갈라진 역사</h3>
      {history.length === 0 ? (
        <p>지금까지 사건과 선택, 시대와 효과 기록이 같아요.</p>
      ) : (
        <ol className="contrasts">
          {history.slice(0, limit).map((row, i) => (
            <li key={row.tick}>
              <small>
                {row.tick}년
                {row.tick > Math.min(game.world.tick, other.world.tick)
                  ? " · 한 세계만 도달"
                  : i === 0
                    ? " · 첫 차이"
                    : ""}
              </small>
              <div className="pair">
                <div>
                  <Markers items={row.current} future={game.world.tick < row.tick} />
                </div>
                <div>
                  <Markers items={row.other} future={other.world.tick < row.tick} />
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
      {history.length > limit && (
        <button className="more-diff" type="button" onClick={() => setLimit(limit + 5)}>
          다른 기록 더 보기 · {history.length - limit}건
        </button>
      )}
      <h3>문명 특성</h3>
      <div className="pair traits">
        <div>
          <small>{left}에만</small>
          {traitList(traits.current)}
        </div>
        <div>
          <small>{right}에만</small>
          {traitList(traits.other)}
        </div>
      </div>
      {traits.common.length > 0 && <p>공통 · {traitList(traits.common)}</p>}
      <h3>문명 지표와 자원</h3>
      <table aria-label="문명 지표와 자원 비교">
        <thead>
          <tr>
            <th scope="col">항목</th>
            <th scope="col">{left}</th>
            <th scope="col">{right}</th>
            <th scope="col">차이</th>
          </tr>
        </thead>
        <Numbers rows={stats} bars />
        <Numbers rows={resources} />
      </table>
      <p>
        차이는 {left} 값에서 {right} 값을 뺀 수치예요.
      </p>
    </section>
  );
}

export function Worlds({ game }: { game: GameSession }) {
  const [selected, setSelected] = useState(game.forkPoint?.parentId ?? game.others.at(-1)?.id);
  const other = game.others.find((b) => b.id === selected);
  if (!other)
    return (
      <>
        <p>
          연대기에서 사건을 골라 ‘평행세계 만들기’를 눌러 보세요. 원본을 남겨 두고 같은 갈림길에서
          다른 결정을 내릴 수 있어요.
        </p>
        <button className="primary" type="button" onClick={() => game.open("history")}>
          연대기 열기 <Icon name="arrow" />
        </button>
      </>
    );
  const all = branches(game);
  const depths: number[] = [];
  for (const b of all) depths[b.id] = b.forkPoint ? (depths[b.forkPoint.parentId] ?? 0) + 1 : 0;
  return (
    <div className="parallel">
      <nav aria-label="평행세계 목록">
        <h3>비교할 세계 선택</h3>
        <ol>
          {all.map(({ id, forkPoint, world, month }) => (
            <li key={id} style={{ paddingLeft: Math.min(depths[id] ?? 0, 3) * 12 }}>
              <button
                type="button"
                className="lineage"
                disabled={game.id === id}
                aria-pressed={id === selected}
                onClick={() => setSelected(id)}
              >
                <span>
                  <Icon name={forkPoint ? "branch" : "history"} size={16} />
                  {nameOf(id)}
                  {game.id === id && <b>현재</b>}
                </span>
                <strong>
                  {world.name} · {world.tick}년 {(month ?? 0) + 1}월
                </strong>
                {forkPoint && (
                  <small>
                    {nameOf(forkPoint.parentId)} → {forkPoint.tick}년 · {forkPoint.title}
                  </small>
                )}
              </button>
            </li>
          ))}
        </ol>
        <button type="button" className="archive-action" onClick={() => game.open("history")}>
          <Icon name="branch" size={16} />
          연대기에서 분기
        </button>
      </nav>
      <Comparison key={other.id} game={game} other={other} />
    </div>
  );
}
