/** Shared identifiers and labels for the simulation and the introductory page. */
export const CORE_STATS = [
  { id: "economy", label: "경제", name: "Economy", description: "생산과 교환의 역량" },
  { id: "technology", label: "기술", name: "Technology", description: "지식과 도구의 발전" },
  { id: "happiness", label: "민심", name: "Happiness", description: "시민이 체감하는 삶의 만족" },
  { id: "security", label: "안보", name: "Security", description: "외부 위협에 대응하는 역량" },
  { id: "environment", label: "환경", name: "Environment", description: "생태계와 자연의 건강" },
  { id: "stability", label: "안정", name: "Stability", description: "제도와 사회 질서의 지속성" },
] as const;

export const RESOURCES = [
  { id: "population", label: "인구", name: "Population" },
  { id: "food", label: "식량", name: "Food" },
  { id: "treasury", label: "국가 재정", name: "Treasury" },
  { id: "territory", label: "영토", name: "Territory" },
] as const;

export const CIVILIZATION_AGES = [
  { id: "settlement", label: "정착 시대", name: "Settlement Age" },
  { id: "agricultural", label: "농경 시대", name: "Agricultural Age" },
  { id: "urban", label: "도시 시대", name: "Urban Age" },
] as const;

export type CoreStatId = (typeof CORE_STATS)[number]["id"];
export type ResourceId = (typeof RESOURCES)[number]["id"];
export type CivilizationAgeId = (typeof CIVILIZATION_AGES)[number]["id"];
