import type { WorldState } from "@/engine";

// Display bands, not simulation rules. Only rebuild a layer when its inputs change.
export function landscape(world: WorldState) {
  const { stats, resources, age, traits, weather, seed } = world;
  const homes = Math.min(18, Math.ceil(resources.population / 18));
  const canopy = Math.floor(stats.environment / 5);
  const technology =
    stats.technology >= 45 ? 3 : stats.technology >= 30 ? 2 : stats.technology >= 15 ? 1 : 0;
  const village = {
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
export function sampler(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
