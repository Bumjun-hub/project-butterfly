import { expect, it } from "vitest";
import { choiceImpact } from "@/rendering/choice-impact";

it("matches water restrictions and levies to the village well and town hall", () => {
  for (const [definitionId, choiceId] of [
    ["drought", "water"],
    ["watershed", "ration"],
  ] as const) {
    expect(
      choiceImpact({
        definitionId,
        choiceId,
        actions: ["REGULATE"],
        changes: { environment: 3, happiness: -3 },
      }),
    ).toMatchObject({ kind: "water", fallback: "광장 우물", text: "환경 +3" });
  }
  for (const [definitionId, choiceId] of [
    ["drought", "levy"],
    ["cooperative", "dues"],
  ] as const) {
    expect(
      choiceImpact({
        definitionId,
        choiceId,
        actions: ["TAX"],
        changes: { treasury: 14, happiness: -8 },
      }),
    ).toMatchObject({ kind: "coin", fallback: "마을 회관", text: "국가 재정 +14" });
  }
});
it("uses the existing workplace and the net result of a compound choice", () => {
  expect(
    choiceImpact({
      definitionId: "harvest",
      choiceId: "study",
      actions: ["TRADE", "RESEARCH"],
      changes: { food: -30, treasury: -8, technology: 1 },
    }),
  ).toMatchObject({ landmark: "school", kind: "star", text: "기술 +1" });
});
it("never invents an increase when the preferred stat is capped", () => {
  expect(
    choiceImpact({
      definitionId: "dispute",
      choiceId: "relief",
      actions: ["DISTRIBUTE"],
      changes: { food: -21 },
    }),
  ).toMatchObject({ text: "식량 -21", positive: false });
});
