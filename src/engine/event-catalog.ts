import type { Action } from "./actions";
import { activeEffects, TRAITS } from "./civilization";
import { AGES } from "./rules";
import type { WorldState } from "./world";

interface Choice {
  id: string;
  title: string;
  // Keep the recorded title stable for replay. The prompt is only shown before choosing.
  prompt: string;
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
        prompt: "물 사용량을 줄이기",
        risk: "물을 아끼는 동안 장사가 위축되고 주민 불만이 커져요.",
        actions: [{ type: "REGULATE", target: "water" }],
      },
      {
        id: "canal",
        title: "수로를 열어 남은 작물을 거둔다",
        prompt: "수로를 내서 남은 작물 수확하기",
        risk: "물을 끌어오면 강 주변 환경이 나빠져요.",
        actions: [{ type: "BUILD", target: "irrigation" }],
      },
      {
        id: "restore",
        title: "상류의 숲을 복원한다",
        prompt: "강 상류에 나무 심기",
        risk: "나무를 심어도 당장 먹을 식량은 늘지 않아요.",
        actions: [forest],
      },
      {
        id: "levy",
        title: "비상세로 복구 자금을 모은다",
        prompt: "복구 비용을 세금으로 걷기",
        risk: "세금 부담으로 민심과 안정이 떨어져요.",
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
        prompt: "주민에게 곡식 나눠 주기",
        risk: "흉년에 쓸 곡식이 줄어요.",
        actions: [share],
      },
      {
        id: "sell",
        title: "곡식을 팔아 국고를 채운다",
        prompt: "곡식을 팔아 국가 재정 늘리기",
        risk: "식량이 부족하면 시대 발전이 늦어질 수 있어요.",
        actions: [sell],
      },
      {
        id: "study",
        title: "판매 대금으로 새 농법을 연구한다",
        prompt: "곡식을 팔아 새 농법 연구하기",
        risk: "판매 수입으로 부족한 연구비는 국가 재정에서 내요.",
        actions: [sell, research],
      },
      {
        id: "fair",
        title: "곡물 장터를 열고 주민에게 배급한다",
        prompt: "곡식을 팔고 주민 몫도 나눠 주기",
        risk: "팔 곡식과 나눠 줄 곡식이 모두 필요해요.",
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
        prompt: "주민 대표와 해결책 논의하기",
        risk: "회의가 이어지는 동안 장터 거래가 줄어요.",
        actions: [council],
      },
      {
        id: "relief",
        title: "공동 창고를 연다",
        prompt: "창고를 열어 식량 나눠 주기",
        risk: "내년에 쓸 식량이 줄어요.",
        actions: [share],
      },
      {
        id: "jobs",
        title: "시장에 일자리를 만든다",
        prompt: "장터에 새 일자리 만들기",
        risk: "장터를 넓히면 주변 녹지가 줄어요.",
        actions: [market],
      },
      {
        id: "fund",
        title: "시장세를 걷어 협상안을 마련한다",
        prompt: "상인에게 세금을 걷고 주민과 협상하기",
        risk: "세금 때문에 협상이 끝나도 민심이 떨어져요.",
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
        prompt: "강 건너에 새 마을 세우기",
        risk: "숲이 줄고 해마다 관리비가 더 들어요.",
        actions: [{ type: "EXPAND", target: "territory" }],
      },
      {
        id: "protect",
        title: "숲을 보호한다",
        prompt: "강 건너 숲 지키기",
        risk: "더 많은 주민이 살 땅은 생기지 않아요.",
        actions: [forest],
      },
      {
        id: "council",
        title: "기존 땅의 이용권을 조정한다",
        prompt: "주민과 땅을 나눠 쓰는 방법 정하기",
        risk: "주민들이 모여 의논하는 동안 거래가 줄어요.",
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
        prompt: "국가 재정으로 장터 넓히기",
        risk: "장터 주변 녹지가 줄어요.",
        actions: [market],
      },
      {
        id: "permit",
        title: "사용료를 걷어 숲을 복원한다",
        prompt: "장터 사용료를 걷고 숲 복원하기",
        risk: "사용료를 내는 상인들의 불만이 커져요.",
        actions: [levy, forest],
      },
      {
        id: "research",
        title: "장터 대신 농법 연구를 지원한다",
        prompt: "장터 대신 새 농법에 투자하기",
        risk: "연구비를 쓰면 마을 관리비가 부족해질 수 있어요.",
        actions: [research],
      },
      {
        id: "academy",
        title: "숲을 보전하는 농업 연구소를 세운다",
        prompt: "농업 연구소를 세우고 숲 복원하기",
        risk: "연구비와 나무 심는 비용이 함께 들어요.",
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
        prompt: "장인들과 일감 나누는 방법 정하기",
        risk: "장인들이 모여 의논하는 동안 거래가 줄어요.",
        actions: [council],
      },
      {
        id: "stalls",
        title: "장인들에게 새 판매 공간을 마련한다",
        prompt: "장인에게 판매 공간 마련해 주기",
        risk: "가게를 지으면서 주변 녹지가 줄어요.",
        actions: [market],
      },
      {
        id: "training",
        title: "장인에게 새 농법을 가르친다",
        prompt: "장인에게 새 농법 가르치기",
        risk: "교육비는 국가 재정에서 나가요.",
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
        prompt: "주민 회의로 창고 관리인 뽑기",
        risk: "회의가 이어지는 동안 장터 거래가 줄어요.",
        actions: [council],
      },
      {
        id: "dues",
        title: "창고 유지비를 세금으로 걷는다",
        prompt: "창고 관리비를 세금으로 걷기",
        risk: "세금 부담으로 민심과 안정이 떨어져요.",
        actions: [levy],
      },
      {
        id: "aid",
        title: "취약한 가구부터 곡식을 나눈다",
        prompt: "형편이 어려운 집부터 곡식 나누기",
        risk: "흉년에 쓸 곡식이 줄어요.",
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
        prompt: "농민과 상인의 물 사용량 줄이기",
        risk: "물 사용이 줄면 장사가 어려워지고 주민 불만이 커져요.",
        actions: [{ type: "REGULATE", target: "water" }],
      },
      {
        id: "treaty",
        title: "마을별 이용 시간을 협상한다",
        prompt: "마을마다 물을 쓸 시간 정하기",
        risk: "물을 쓸 수 있는 시간이 줄어 거래가 줄어요.",
        actions: [council],
      },
      {
        id: "canal",
        title: "농지까지 수로를 잇는다",
        prompt: "논밭까지 수로 만들기",
        risk: "공사로 강 주변 환경이 나빠져요.",
        actions: [{ type: "BUILD", target: "irrigation" }],
      },
    ],
  },
] as const satisfies readonly EventDefinition[];

export type EventId = (typeof EVENTS)[number]["id"];
