import { CONSEQUENCES, type Impact, type Resolution } from "@/engine";
import { CIVILIZATION_AGES, CORE_STATS, RESOURCES } from "@/engine/catalog";
import { EFFECTS, TRAITS } from "@/engine/civilization";
import { buildingsFor, landmarks } from "@/rendering/landmarks";

const quantities = [...CORE_STATS, ...RESOURCES];
export function label(key: string) {
  return quantities.find(({ id }) => id === key)?.label ?? key;
}

export function Changes({ value }: { value: Resolution["civilization"] }) {
  const lines = [
    ...value.gained.map((id) => `${TRAITS[id].name} 획득`),
    ...Object.entries(EFFECTS).flatMap(([id, effect]) => {
      const end = value.applied[id as keyof typeof EFFECTS];
      return end === undefined ? [] : [effect.name + (end === null ? " 발생" : ` · ${end}년까지`)];
    }),
    ...value.ended.map((id) => `${EFFECTS[id].name} 해제`),
  ];
  return lines.length ? <span className="awards">{lines.join(" · ")}</span> : null;
}

export function Deltas({ changes }: { changes: Resolution["changes"] }) {
  return (
    <span className="deltas">
      {Object.entries(changes).map(([key, value]) => (
        <span className={value > 0 ? "positive" : "negative"} key={key}>
          {label(key)} {value > 0 ? "+" : ""}
          {value}
        </span>
      ))}
    </span>
  );
}

export function ImpactResult({ impact }: { impact: Impact }) {
  return (
    <>
      <strong>
        {CONSEQUENCES[impact.source.kind].title} ·{" "}
        {{ applied: "실현", cancelled: "중단", limited: "한도 도달" }[impact.status]}
      </strong>
      <p>{impact.reason}</p>
      {impact.enabledAge && (
        <p>
          {CIVILIZATION_AGES.find((age) => age.id === impact.enabledAge)?.label} 진입 조건을
          충족하는 데 기여했어요.
        </p>
      )}
      {impact.status === "applied" ? <Deltas changes={impact.changes} /> : <p>지표 변화 없음</p>}
    </>
  );
}

export function Outcome({ resolution }: { resolution: Resolution }) {
  const names = buildingsFor(resolution.definitionId, resolution.choiceId).map(
    (id) => landmarks[id].name,
  );
  return (
    <>
      <Deltas changes={resolution.changes} />
      {names.length > 0 && <span className="echo">관련 건물 · {names.join(" · ")}</span>}
      <Changes value={resolution.civilization} />
    </>
  );
}
