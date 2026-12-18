import type { Resolution } from "@/engine";
import { CORE_STATS, RESOURCES } from "@/engine/catalog";
import { buildingsFor } from "./landmarks";

const quantities = [...CORE_STATS, ...RESOURCES];
const effects = {
  TAX: ["coin", "treasury"],
  TRADE: ["coin", "treasury"],
  INVEST: ["coin", "economy"],
  REGULATE: ["water", "environment"],
  BUILD: ["water", "food"],
  DISTRIBUTE: ["heart", "happiness"],
  RESEARCH: ["star", "technology"],
  PROTECT: ["leaf", "environment"],
  NEGOTIATE: ["speech", "stability"],
  EXPAND: ["flag", "territory"],
} as const satisfies Record<
  Resolution["actions"][number],
  readonly [string, keyof Resolution["changes"]]
>;

// Composite choices end with their main action (e.g. trade, then research).
export function choiceImpact({
  actions,
  changes,
  definitionId,
  choiceId,
}: Pick<Resolution, "actions" | "changes" | "definitionId" | "choiceId">) {
  const action = actions.at(-1);
  if (!action) return;
  const [kind, preferred] = effects[action];
  const quantity =
    quantities.find((q) => q.id === preferred && changes[q.id]) ??
    quantities.find((q) => (changes[q.id] ?? 0) > 0) ??
    quantities.find((q) => changes[q.id]);
  if (!quantity) return;
  const value = changes[quantity.id];
  if (!value) return;
  return {
    kind,
    landmark: buildingsFor(definitionId, choiceId).at(-1),
    fallback: action === "REGULATE" ? "광장 우물" : "마을 회관",
    text: `${quantity.label} ${value > 0 ? "+" : ""}${value}`,
    positive: value > 0,
  };
}

export type ChoiceImpact = NonNullable<ReturnType<typeof choiceImpact>>;

export function createImpact(node: HTMLElement, impact: ChoiceImpact) {
  node.dataset.effect = impact.kind;
  const badge = document.createElement("b");
  badge.className = "impact-value";
  badge.textContent = impact.text;
  if (!impact.positive) badge.classList.add("negative");
  const sparks = Array.from({ length: 7 }, () => {
    const particle = document.createElement("span");
    particle.className = "impact-particle";
    node.append(particle);
    return particle;
  });
  node.append(badge);
  return (t: number, x: number, width: number) => {
    const shift = Math.max(58, Math.min(width - 58, x)) - x;
    badge.style.opacity = String(Math.min(1, t * 8, (1 - t) * 5));
    badge.style.transform = `translate(calc(-50% + ${shift}px),${-89 - 32 * t}px)`;
    sparks.forEach((spark, i) => {
      const p = Math.min(1, Math.max(0, (t - 0.035 * (i % 3)) * 1.18));
      const side = (i - 3) / 3;
      const spread = side * 68 * (1 - (1 - p) ** 2);
      const falling = impact.kind === "water" || impact.kind === "coin";
      const y = falling
        ? -4 * p * (1 - p) * (55 - 20 * Math.abs(side)) + p * 8
        : -p * (78 - 22 * Math.abs(side));
      const rotate =
        impact.kind === "leaf"
          ? 70 * Math.sin(i + 5 * p)
          : side * 22 - (impact.kind === "water" ? 45 : 0);
      spark.style.opacity = String(Math.min(1, p * 10, (1 - p) * 4));
      spark.style.transform = `translate(${spread}px,${y}px) rotate(${rotate}deg) scale(${0.6 + 0.55 * Math.sin(p * Math.PI)})`;
    });
  };
}
