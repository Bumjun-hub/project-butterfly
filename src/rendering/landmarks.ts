import type { RecordEntry, Resolution } from "@/engine";
import type { EVENTS } from "@/engine/event-catalog";

// Public buildings use the outer lots, leaving the residents' home routes intact.
export const landmarks = {
  council: { name: "의사당", lot: 8, role: "서기관", task: "회의록을 쓰는 중" },
  school: { name: "농업 학당", lot: 9, role: "교사", task: "농법을 가르치는 중" },
  lab: { name: "농업 연구소", lot: 10, role: "연구원", task: "새싹을 관찰하는 중" },
  granary: { name: "공동 창고", lot: 12, role: "창고지기", task: "곡식 자루 운반 중" },
  market: { name: "곡물 장터", lot: 13, role: "상인", task: "손님을 부르는 중" },
  forest: { name: "숲지기 오두막", lot: 14, role: "숲지기", task: "묘목에 물을 주는 중" },
  smithy: { name: "대장간", lot: 15, role: "대장장이", task: "쇠를 두드리는 중" },
  water: { name: "수로 관리소", lot: 17, role: "수로지기", task: "수문을 조절하는 중" },
  post: { name: "개척자 초소", lot: 7, role: "파수꾼", task: "망원경으로 정찰 중" },
} as const;
export type Landmark = keyof typeof landmarks;
type Event = (typeof EVENTS)[number];
type Catalog = { [E in Event as E["id"]]: Record<E["choices"][number]["id"], Landmark[]> };
const choices: Catalog = {
  harvest: { share: ["granary"], sell: ["market"], study: ["school"], fair: ["market", "granary"] },
  drought: { water: [], canal: ["water"], restore: ["forest"], levy: [] },
  dispute: { council: ["council"], relief: ["granary"], jobs: ["market"], fund: ["council"] },
  frontier: { settle: ["post"], protect: ["forest"], council: ["council"] },
  market: {
    invest: ["market"],
    permit: ["forest"],
    research: ["school"],
    academy: ["lab", "forest"],
  },
  workshop: { guild: ["smithy"], stalls: ["smithy", "market"], training: ["smithy", "school"] },
  cooperative: { assembly: ["council"], dues: [], aid: ["granary"] },
  watershed: { ration: [], treaty: ["council"], canal: ["water"] },
};

export function buildingsFor(
  event: Resolution["definitionId"],
  choice: string,
): readonly Landmark[] {
  const options: Partial<Record<string, Landmark[]>> = choices[event];
  return Object.hasOwn(options, choice) ? (options[choice] ?? []) : [];
}

export function builtLandmarks(history: readonly RecordEntry[]) {
  const built = new Map<Landmark, { year: number; choice: string }>();
  for (const entry of history) {
    if (entry.kind !== "choice") continue;
    const { resolution, year, choice } = entry.decision;
    for (const id of buildingsFor(resolution.definitionId, resolution.choiceId)) {
      if (!built.has(id)) built.set(id, { year, choice });
    }
  }
  return built;
}
