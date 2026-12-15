import { Fragment } from "react";
import { CONSEQUENCES, causePath, type CauseNode } from "@/engine";
import { ImpactResult } from "./Outcome";

type Props = {
  graph: ReadonlyMap<string, CauseNode>;
  selected: string;
  tick: number;
  select: (id: string | null) => void;
};
export function Causality({ graph, selected, tick, select }: Props) {
  const steps = causePath(graph, selected);
  const last = steps.at(-1);
  return (
    <div className="chronicle">
      <button className="archive-action" type="button" onClick={() => select(null)}>
        ← 전체 기록
      </button>
      <h3>나비효과</h3>
      <select
        className="cause-picker"
        aria-label="추적할 변화"
        value={selected}
        onChange={(e) => select(e.currentTarget.value)}
      >
        {[...graph.values()].reverse().map(({ source, impact }) => (
          <option value={source.id} key={source.id}>
            {source.sourceTick}년 선택 → {source.dueTick}년 {CONSEQUENCES[source.kind].title}
            {!impact ? " (예정)" : ""}
          </option>
        ))}
      </select>
      <ol aria-label="원인과 결과">
        {steps.map(({ source, decision, impact, lastYear, followUp }) => {
          const rule = CONSEQUENCES[source.kind];
          return (
            <Fragment key={source.id}>
              <li>
                <div className="year-label">{source.sourceTick}년 · 선택</div>
                <strong>{decision.title}</strong>
                <p>{decision.choice}</p>
              </li>
              <li>
                <div className="year-label">
                  {source.dueTick}년 · {impact ? "결과" : "판정 예정"}
                </div>
                {impact ? (
                  <ImpactResult impact={impact} />
                ) : (
                  <>
                    <strong>{rule.title}</strong>
                    <p>{rule.hint}</p>
                  </>
                )}
                {impact?.status === "applied" && !followUp && (
                  <p>
                    {tick >= lastYear
                      ? "후속 사건 없이 기회가 지나갔어요."
                      : `${lastYear}년까지 상황에 따라 후속 사건이 일어날 수 있어요.`}
                  </p>
                )}
              </li>
            </Fragment>
          );
        })}
        {last?.followUp && (
          <li>
            <div className="year-label">{last.followUp.tick}년 · 후속 사건</div>
            <strong>{last.followUp.title}</strong>
            <p>{last.followUp.outcome ?? "결정 대기 중"}</p>
            {last.children.map((id) => {
              const child = graph.get(id);
              return (
                child && (
                  <button
                    key={id}
                    type="button"
                    className="archive-action"
                    onClick={() => select(id)}
                  >
                    {CONSEQUENCES[child.source.kind].title}까지 보기 →
                  </button>
                )
              );
            })}
          </li>
        )}
      </ol>
    </div>
  );
}
