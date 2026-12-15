import { InstancedMesh, Mesh } from "three";
import { describe, expect, it, vi } from "vitest";
import { createWorld } from "@/engine";
import { createIslandScene } from "@/rendering/diorama";
import { landscape } from "@/rendering/landscape";
import { walk } from "@/rendering/residents";

const first = landscape(createWorld(12345));
function plan(homes: number) {
  return { ...first, village: { ...first.village, homes } };
}
function create() {
  const model = createIslandScene();
  model.sync(first);
  function find(name: string) {
    const obj = model.scene.getObjectByName(name);
    if (!(obj instanceof Mesh)) throw new Error(name);
    return obj;
  }
  return { model, find };
}

describe("village animation", () => {
  it("crosses the river on the deck, walks down to the dock and pauses before heading back", () => {
    const sample = (i: number) => Array.from({ length: 500 }, (_, t) => walk(i, t * 0.05));
    const deck = sample(0).filter((p) => p.x >= -3.5 && p.x <= -1.9);
    expect(deck.length).toBeGreaterThan(30);
    expect(deck.every((p) => p.y >= 0.195 && p.z > 0.67 && p.z < 1.27)).toBe(true);
    const pier = sample(1);
    expect(pier.some((p) => p.z > 7.4 && p.y < -0.47)).toBe(true);
    expect(pier.some((p) => p.turn > 0.1 && p.turn < 0.9 && p.stride === 0)).toBe(true);
  });
  it("animates instanced walkers, limbs and sails without replacing geographic buffers", () => {
    const { model, find } = create();
    const terrain = find("terrain").geometry;
    const data = JSON.stringify(first);
    const people = find("residents"),
      legs = find("legs");
    if (!(people instanceof InstancedMesh && legs instanceof InstancedMesh))
      throw Error("missing walkers");
    const before = people.instanceMatrix.array.slice(),
      stride = legs.instanceMatrix.array.slice();
    expect(people.count).toBe(6);
    expect(find("mill-sails").parent?.visible).toBe(false);
    model.animate(0.25);
    expect(before).not.toEqual(people.instanceMatrix.array);
    expect(stride).not.toEqual(legs.instanceMatrix.array);
    model.sync({ ...first, village: { ...first.village, age: "agricultural" } }, true);
    expect(find("mill-sails").parent?.visible).toBe(true);
    const angle = find("mill-sails").rotation.z;
    model.animate(0.5);
    expect(find("mill-sails").rotation.z).toBeLessThan(angle);
    expect(find("terrain").geometry).toBe(terrain);
    expect(JSON.stringify(first)).toBe(data);
    model.sync(plan(0));
    expect(people.count).toBe(0);
    const release = vi.spyOn(people, "dispose"),
      blade = vi.spyOn(find("mill-sails").geometry, "dispose");
    model.dispose();
    expect(release).toHaveBeenCalledOnce();
    expect(blade).toHaveBeenCalledOnce();
  });
  it("assembles each house once, then merges it into the same finished village as a reload", () => {
    const { model, find } = create();
    model.sync(plan(7), true);
    const base = find("base").geometry;
    const release = vi.spyOn(base, "dispose");
    expect(find("walls").visible).toBe(false);
    expect(find("roof").visible).toBe(false);
    model.animate(0.55);
    expect(find("frame").scale.y).toBeGreaterThan(0.5);
    model.sync({ ...plan(7), weather: "rain" }, true);
    model.animate(0.6);
    expect(find("walls").visible).toBe(true);
    expect(find("roof").visible).toBe(false);
    model.animate(0.67);
    expect(find("roof").visible).toBe(true);
    expect(find("roof").scale.x).toBeLessThan(1);
    expect(model.animate(0.65)).toBe(true);
    expect(release).toHaveBeenCalledOnce();
    expect(model.building).toBe(false);
    expect(model.scene.getObjectByName("construction")).toBeUndefined();
    const reloaded = create();
    reloaded.model.sync(plan(7));
    expect(find("village").geometry.getAttribute("position").array).toEqual(
      reloaded.find("village").geometry.getAttribute("position").array,
    );
    reloaded.model.dispose();
    model.dispose();
  });
  it("retains progress on fast consecutive growth and clears transient work on switching worlds", () => {
    const { model, find } = create();
    model.sync(plan(8), true);
    model.animate(1.15);
    model.sync(plan(9), true);
    expect(find("walls").visible).toBe(true);
    model.animate(1.4);
    expect(model.building).toBe(true);
    const release = vi.spyOn(find("frame").geometry, "dispose");
    model.sync(plan(9));
    expect(release).toHaveBeenCalledOnce();
    expect(model.building).toBe(false);
    model.sync(plan(10), true);
    model.sync(plan(5), true);
    expect(model.building).toBe(false);
    model.dispose();
  });
});
