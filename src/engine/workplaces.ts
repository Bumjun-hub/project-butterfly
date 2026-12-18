import type { EVENTS } from "./event-catalog";
import type { Resolution } from "./events";
import type { WorldState } from "./world";

export const WORKPLACES = {
  council: { target: "stability", amount: 3 },
  school: { target: "researchLimit", amount: 3 },
  lab: { target: "harvest", amount: 3 },
  granary: { target: "preserved", amount: 4 },
  market: { target: "revenue", amount: 3 },
  forest: { target: "environment", amount: 3 },
  smithy: { target: "economy", amount: 3 },
  water: { target: "harvest", amount: 5 },
  post: { target: "security", amount: 4 },
} as const;
export type Landmark = keyof typeof WORKPLACES;
export interface Work {
  readonly building: Landmark;
  readonly status: "active" | "rain" | "vacant";
  readonly amount: number;
}

export function staffedBuildings(buildings: readonly Landmark[], population: number) {
  return buildings.slice(0, population);
}

export function annualWork(
  world: WorldState,
  weather: WorldState["weather"],
  spoilage: number,
): Work[] {
  const staffed = staffedBuildings(world.buildings, world.resources.population);
  return world.buildings.map((building) => {
    const status = !staffed.includes(building) ? "vacant" : weather === "rain" ? "rain" : "active";
    const { target, amount } = WORKPLACES[building];
    return {
      building,
      status,
      amount:
        status !== "active" ? 0 : target === "preserved" ? Math.min(amount, spoilage) : amount,
    };
  });
}

export function benefit(
  work: readonly Work[] | undefined,
  target: (typeof WORKPLACES)[Landmark]["target"],
) {
  return (
    work?.reduce(
      (sum, item) => (WORKPLACES[item.building].target === target ? sum + item.amount : sum),
      0,
    ) ?? 0
  );
}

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
