import { staffedBuildings } from "@/engine/workplaces";
import type { WorldState } from "@/engine";
import type { Landmark } from "./landmarks";

// Display bands, not simulation rules. Only rebuild a layer when its inputs change.
export function landscape(world: WorldState, buildings: readonly Landmark[] = world.buildings) {
  const { stats, resources, age, traits, weather, seed } = world;
  const homes = Math.min(18, Math.ceil(resources.population / 18));
  const canopy = Math.floor(stats.environment / 5);
  const technology =
    stats.technology >= 45 ? 3 : stats.technology >= 30 ? 2 : stats.technology >= 15 ? 1 : 0;
  const village = {
    staffed: staffedBuildings(buildings, resources.population),
    buildings: homes ? buildings : [],
    homes,
    technology,
    age,
    scholars: traits.includes("scholars"),
    community: traits.includes("community"),
    outpost: resources.territory > 1,
  };
  return { seed, canopy, village, weather };
}

export type Landscape = ReturnType<typeof landscape>;

export function precipitation(weather: Landscape["weather"], month: number) {
  if (weather !== "rain") return "clear";
  return seasonOf(month) === "겨울" ? "snow" : "rain";
}

export function seasonOf(month: number) {
  if (month === 11 || month < 2) return "겨울";
  if (month < 5) return "봄";
  if (month < 8) return "여름";
  return "가을";
}

export const lightModes = ["자동", "노을", "밤", "새벽", "낮"] as const;
export type LightMode = (typeof lightModes)[number];

export const occupations = [
  { id: 2, name: "농부", portrait: "farmer" },
  { id: 1, name: "어부", portrait: "fisher" },
  { id: 0, name: "짐꾼", portrait: "porter" },
  { id: 4, name: "물지게꾼", portrait: "water" },
];
export function taskFor(id: number, month: number, working: boolean, returning: boolean) {
  switch (id) {
    case 2:
      if (returning) return working ? "광장에서 짐 정리" : "광장으로 돌아가는 중";
      if (!working) return "밭으로 가는 중";
      return month < 2 || month === 11
        ? "밭고랑 정비"
        : month < 5
          ? "파종 준비"
          : month < 8
            ? "잡초 뽑기"
            : "곡식 수확";
    case 1:
      return returning
        ? working
          ? "어획물 정리"
          : "마을로 운반 중"
        : working
          ? "부두에서 낚시"
          : "부두로 가는 중";
    case 0:
      return returning
        ? working
          ? "짐 내려놓기"
          : "다리 건너 운반 중"
        : working
          ? "짐 싣기"
          : "광장으로 가는 중";
    default:
      return returning
        ? working
          ? "우물에서 물 긷기"
          : "우물로 돌아가는 중"
        : working
          ? "물통 비우기"
          : "부두로 물 배달";
  }
}
export function sampler(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
