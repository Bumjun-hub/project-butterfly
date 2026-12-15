import type { Resolution } from "@/engine";
import { CORE_STATS, RESOURCES } from "@/engine/catalog";
import { EFFECTS, TRAITS } from "@/engine/civilization";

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

export function Outcome({ resolution }: { resolution: Resolution }) {
  return (
    <>
      <div className="deltas">
        {Object.entries(resolution.changes).map(([key, value]) => (
          <span className={value > 0 ? "positive" : "negative"} key={key}>
            {label(key)} {value > 0 ? "+" : ""}
            {value}
          </span>
        ))}
      </div>
      <Changes value={resolution.civilization} />
    </>
  );
}
