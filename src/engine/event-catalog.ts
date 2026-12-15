import type { Action } from "./actions";
import { activeEffects, TRAITS } from "./civilization";
import { AGES } from "./rules";
import type { WorldState } from "./world";

interface Choice {
  id: string;
  title: string;
  risk: string;
  actions: readonly Action[];
  unlocked?: (world: WorldState) => boolean;
}

export interface EventDefinition {
  id: string;
  requiresCause?: boolean;
  category: string;
  title: string;
  description: string;
  significance: string;
  eligible: (world: WorldState) => boolean;
  priority: number;
  weight: number;
  cooldown: number;
  choices: readonly Choice[];
}

const sell = { type: "TRADE", target: "food" } as const;
const share = { type: "DISTRIBUTE", target: "food" } as const;
const levy = { type: "TAX", target: "market" } as const;
const forest = { type: "PROTECT", target: "forest" } as const;
const research = { type: "RESEARCH", target: "farming" } as const;
const council = { type: "NEGOTIATE", target: "council" } as const;
const market = { type: "INVEST", target: "market" } as const;

export const EVENTS = [
  {
    id: "drought",
    category: "climate",
    title: "갈라지는 논바닥",
    description:
      "비가 오지 않아 마을의 비축 식량이 한 해를 버티기 어렵다. 물길을 돌릴지 논의가 시작됐다.",
    significance: "물 사용과 다음 수확의 균형",
    eligible: ({ weather, resources }) =>
      weather === "clear" && resources.food < resources.population,
    priority: 2,
    weight: 3,
    cooldown: 5,
    choices: [
      {
        id: "water",
        title: "물 사용을 제한한다",
        risk: "생산과 민심이 위축된다.",
        actions: [{ type: "REGULATE", target: "water" }],
      },
      {
        id: "canal",
        title: "수로를 열어 남은 작물을 거둔다",
        risk: "하천 환경이 악화된다.",
        actions: [{ type: "BUILD", target: "irrigation" }],
      },
      {
        id: "restore",
        title: "상류의 숲을 복원한다",
        risk: "당장 식량은 늘지 않는다.",
        actions: [forest],
      },
      {
        id: "levy",
        title: "비상세로 복구 자금을 모은다",
        risk: "민심과 안정이 떨어진다.",
        actions: [levy],
      },
    ],
  },
  {
    id: "harvest",
    category: "agriculture",
    title: "창고를 채운 곡식",
    description: "비가 넉넉히 내렸다. 일 년 치 식량을 확보한 마을에 상인들이 찾아왔다.",
    significance: "비축 식량의 분배와 교역",
    eligible: ({ weather, resources }) =>
      weather === "rain" && resources.food >= resources.population,
    priority: 1,
    weight: 4,
    cooldown: 6,
    choices: [
      {
        id: "share",
        title: "주민에게 곡식을 나눈다",
        risk: "흉년에 쓸 비축량이 줄어든다.",
        actions: [share],
      },
      {
        id: "sell",
        title: "곡식을 팔아 국고를 채운다",
        risk: "비축량이 줄어 시대 발전이 늦어질 수 있다.",
        actions: [sell],
      },
      {
        id: "study",
        title: "판매 대금으로 새 농법을 연구한다",
        risk: "수익이 부족하면 국고를 더 써야 한다.",
        actions: [sell, research],
      },
      {
        id: "fair",
        title: "곡물 장터를 열고 주민에게 배급한다",
        risk: "거래와 배급에 모두 식량이 든다.",
        unlocked: ({ effects }) => activeEffects(effects).includes("boom"),
        actions: [sell, share],
      },
    ],
  },
  {
    id: "dispute",
    category: "society",
    title: "광장의 구호",
    description: "생활이 팍팍해진 주민들이 광장에 모였다. 상인과 농민이 서로 다른 해법을 요구한다.",
    significance: "민심과 제도에 대한 신뢰",
    eligible: ({ stats, effects }) =>
      stats.happiness <= 55 ||
      stats.stability <= 50 ||
      effects.scarcity === null ||
      effects.unrest === null,
    priority: 2,
    weight: 2,
    cooldown: 4,
    choices: [
      {
        id: "council",
        title: "대표단과 협상한다",
        risk: "협상 동안 시장 운영이 위축된다.",
        actions: [council],
      },
      {
        id: "relief",
        title: "공동 창고를 연다",
        risk: "다음 해의 식량 여유가 줄어든다.",
        actions: [share],
      },
      {
        id: "jobs",
        title: "시장에 일자리를 만든다",
        risk: "환경에 부담이 생긴다.",
        actions: [market],
      },
      {
        id: "fund",
        title: "시장세를 걷어 협상안을 마련한다",
        risk: "세금 부담으로 민심이 떨어진다.",
        actions: [levy, council],
      },
    ],
  },
  {
    id: "frontier",
    category: "land",
    title: "강 건너의 빈 땅",
    description: "마을이 수용 한계에 가까워졌다. 강 건너 숲을 개간하자는 제안이 들어왔다.",
    significance: "영토와 인구 수용력",
    eligible: ({ age, resources, traits }) =>
      age !== "settlement" &&
      resources.population * 100 >=
        resources.territory *
          AGES[age].capacityPerLand *
          (traits.includes("pioneers") ? TRAITS.pioneers.occupancyPercent : 90),
    priority: 1,
    weight: 3,
    cooldown: 12,
    choices: [
      {
        id: "settle",
        title: "강 건너에 정착지를 세운다",
        risk: "환경과 안정이 떨어지고 매년 관리비가 늘어난다.",
        actions: [{ type: "EXPAND", target: "territory" }],
      },
      { id: "protect", title: "숲을 보호한다", risk: "인구 수용력은 그대로다.", actions: [forest] },
      {
        id: "council",
        title: "기존 땅의 이용권을 조정한다",
        risk: "경제 활동이 둔화된다.",
        actions: [council],
      },
    ],
  },
  {
    id: "market",
    category: "economy",
    title: "새 장터의 청원",
    description: "교역이 늘면서 상인들이 장터를 넓혀 달라고 청원했다.",
    significance: "시장 성장과 환경 비용",
    eligible: ({ stats }) => stats.economy >= 35,
    priority: 1,
    weight: 2,
    cooldown: 8,
    choices: [
      {
        id: "invest",
        title: "국고로 장터를 넓힌다",
        risk: "주변 녹지가 줄어든다.",
        actions: [market],
      },
      {
        id: "permit",
        title: "사용료를 걷어 숲을 복원한다",
        risk: "상인들의 불만이 커진다.",
        actions: [levy, forest],
      },
      {
        id: "research",
        title: "장터 대신 농법 연구를 지원한다",
        risk: "국고가 줄어 유지비가 부족해질 수 있다.",
        actions: [research],
      },
      {
        id: "academy",
        title: "숲을 보전하는 농업 연구소를 세운다",
        risk: "연구와 숲 복원에 국고를 함께 쓴다.",
        unlocked: ({ traits }) => traits.includes("scholars"),
        actions: [research, forest],
      },
    ],
  },
  {
    id: "workshop",
    category: "technology",
    requiresCause: true,
    title: "손을 멈춘 장인들",
    description:
      "새 도구를 쓰는 작업장이 늘었다. 일감을 잃은 장인들이 광장에 모여 대책을 요구한다.",
    significance: "기술 보급과 일자리",
    priority: 2,
    weight: 4,
    cooldown: 10,
    eligible: ({ stats }) => stats.technology >= 18 && stats.economy >= 32,
    choices: [
      {
        id: "guild",
        title: "장인들과 일감 배분을 협상한다",
        risk: "거래가 잠시 느려진다.",
        actions: [council],
      },
      {
        id: "stalls",
        title: "장인들에게 새 판매 공간을 마련한다",
        risk: "시장 확대로 환경에 부담이 생긴다.",
        actions: [market],
      },
      {
        id: "training",
        title: "장인에게 새 농법을 가르친다",
        risk: "재교육에 국고를 쓴다.",
        actions: [research],
      },
    ],
  },
  {
    id: "cooperative",
    category: "society",
    requiresCause: true,
    title: "공동 창고의 열쇠",
    description: "마을 사람들이 공동 창고의 운영권을 두고 모였다. 누가 창고를 맡아야 할까?",
    significance: "공동 자원의 관리",
    priority: 2,
    weight: 4,
    cooldown: 9,
    eligible: ({ stats, resources }) =>
      stats.happiness >= 60 || resources.food * 2 < resources.population,
    choices: [
      {
        id: "assembly",
        title: "주민 회의를 열어 관리인을 뽑는다",
        risk: "논의하는 동안 거래가 위축된다.",
        actions: [council],
      },
      {
        id: "dues",
        title: "창고 유지비를 세금으로 걷는다",
        risk: "추가 부담에 주민이 반발한다.",
        actions: [levy],
      },
      {
        id: "aid",
        title: "취약한 가구부터 곡식을 나눈다",
        risk: "다음 흉년에 쓸 비축량이 줄어든다.",
        actions: [share],
      },
    ],
  },
  {
    id: "watershed",
    category: "land",
    requiresCause: true,
    title: "숲 아래의 물길",
    description: "상류의 숲이 되살아났다. 하류 농민과 상인이 물길의 이용권을 두고 맞선다.",
    significance: "물길 이용과 보전",
    priority: 2,
    weight: 4,
    cooldown: 10,
    eligible: ({ stats, weather }) => stats.environment >= 45 && weather === "clear",
    choices: [
      {
        id: "ration",
        title: "물을 나눠 쓰도록 제한한다",
        risk: "장터의 생산과 민심이 위축된다.",
        actions: [{ type: "REGULATE", target: "water" }],
      },
      {
        id: "treaty",
        title: "마을별 이용 시간을 협상한다",
        risk: "거래 시간이 짧아진다.",
        actions: [council],
      },
      {
        id: "canal",
        title: "농지까지 수로를 잇는다",
        risk: "공사로 하천이 훼손된다.",
        actions: [{ type: "BUILD", target: "irrigation" }],
      },
    ],
  },
] as const satisfies readonly EventDefinition[];

export type EventId = (typeof EVENTS)[number]["id"];
