import { DirectionalLight, Mesh, Raycaster, Vector3 } from "three";
import { describe, expect, it, vi } from "vitest";
import { createWorld, step } from "@/engine";
import { createIslandScene } from "@/rendering/diorama";
import { landscape } from "@/rendering/landscape";
import { settlement, woodland } from "@/rendering/village";

type Model = ReturnType<typeof createIslandScene>;
function mesh(model: Model, name: string) {
  const object = model.scene.getObjectByName(name);
  if (!(object instanceof Mesh)) throw Error("missing island layer");
  return object;
}
const initial = createWorld(12345);
const first = landscape(initial);

describe("3D island layers", () => {
  it("reads the real world without advancing time, changing it or consuming either RNG", () => {
    const original = JSON.stringify(initial);
    expect(first).toMatchObject({
      seed: 12345,
      village: { homes: 6, age: "settlement", technology: 0 },
      canopy: 16,
    });
    expect(
      landscape({ ...initial, rngState: 1, eventRngState: 2, tick: 12, name: "섬" }),
    ).toStrictEqual(first);
    const a = woodland(first.seed, first.canopy);
    const b = woodland(first.seed, first.canopy);
    expect(a.getAttribute("position").array).toStrictEqual(b.getAttribute("position").array);
    expect(JSON.stringify(initial)).toBe(original);
    expect(step(initial)).toStrictEqual(step(createWorld(12345)));
    a.dispose();
    b.dispose();
  });

  it("adds buildings, floors and mill geometry with population, technology and age", () => {
    const houses = settlement(first.seed, first.village);
    const count = houses.getAttribute("position").count;
    const variations = [
      { ...initial, resources: { ...initial.resources, population: 150 } },
      { ...initial, stats: { ...initial.stats, technology: 15 } },
      { ...initial, age: "agricultural" as const },
      { ...initial, age: "urban" as const },
    ];
    for (const world of variations) {
      const geometry = settlement(world.seed, landscape(world).village);
      expect(geometry.getAttribute("position").count).toBeGreaterThan(count);
      geometry.dispose();
    }
    houses.dispose();
    expect(
      landscape({ ...initial, resources: { ...initial.resources, population: 1_000_000_000 } })
        .village.homes,
    ).toBe(18);
    const empty = settlement(initial.seed, { ...first.village, homes: 0 });
    expect(empty.getAttribute("position").count).toBe(0);
    empty.dispose();
  });

  it("picks only current village triangles and reuses the village positions for highlighting", () => {
    const model = createIslandScene();
    const school = landscape(initial, ["school"]);
    model.sync(school);
    model.scene.updateMatrixWorld(true);
    const ray = new Raycaster(new Vector3(-4.19, 12, -0.17), new Vector3(0, -1, 0));
    const picked = model.pick(ray);
    expect(picked?.landmark).toBe("school");
    model.emphasize(picked);
    const glow = mesh(model, "building-highlight");
    expect(glow.visible).toBe(true);
    expect(glow.geometry.getAttribute("position")).toBe(
      mesh(model, "village").geometry.getAttribute("position"),
    );
    expect(glow.geometry.drawRange.count).toBeGreaterThan(0);
    model.sync(first);
    expect(model.pick(ray)).toBeNull();
    model.emphasize(null);
    expect(glow.visible).toBe(false);
    model.dispose();
  });

  it("thins the canopy and replaces only affected buffers", () => {
    const model = createIslandScene();
    model.sync(first);
    const trees = mesh(model, "trees").geometry;
    const removed = vi.spyOn(trees, "dispose");
    const coast = mesh(model, "terrain").geometry;
    const homes = mesh(model, "village").geometry;
    const sun = model.scene.children.find((object) => object instanceof DirectionalLight);
    const clear = sun?.intensity;
    model.sync({ ...first, weather: "rain" });
    expect(sun?.intensity).not.toBe(clear);
    expect(removed).not.toHaveBeenCalled();
    model.sync(landscape({ ...initial, stats: { ...initial.stats, environment: 10 } }));
    expect(removed).toHaveBeenCalledOnce();
    expect(mesh(model, "trees").geometry.getAttribute("position").count).toBeLessThan(
      trees.getAttribute("position").count,
    );
    expect(mesh(model, "terrain").geometry).toBe(coast);
    expect(mesh(model, "village").geometry).toBe(homes);
    model.sync(landscape(createWorld(42)));
    expect(mesh(model, "terrain").geometry).not.toBe(coast);
    model.dispose();
  });

  it("keeps four finite static layers across a century and releases them, their shared material and shadow", () => {
    let world = initial;
    const model = createIslandScene();
    const observed = new Set<object>();
    let disposed = 0,
      peakTriangles = 0;
    for (let year = 0; year <= 100; year++) {
      model.sync(landscape(world));
      const layers = model.scene.children.filter((m) => m instanceof Mesh);
      expect(layers).toHaveLength(4);
      let vertices = 0;
      for (const layer of layers) {
        const g = layer.geometry;
        vertices += g.getAttribute("position").count;
        if (!observed.has(g)) {
          observed.add(g);
          expect(Number.isFinite(g.boundingSphere?.radius)).toBe(true);
          g.addEventListener("dispose", () => {
            disposed++;
          });
        }
      }
      expect(observed.size - disposed).toBe(4);
      peakTriangles = Math.max(peakTriangles, vertices / 3);
      world = step(world);
    }
    expect(peakTriangles).toBeLessThan(30000);
    const release = vi.spyOn(mesh(model, "terrain").material, "dispose");
    const light = model.scene.children.find((o) => o instanceof DirectionalLight);
    if (!light) throw Error("missing sunlight");
    const releaseShadow = vi.spyOn(light.shadow, "dispose");
    model.dispose();
    expect(release).toHaveBeenCalledOnce();
    expect(releaseShadow).toHaveBeenCalledOnce();
    expect(disposed).toEqual(observed.size);
    expect(model.scene.children).toHaveLength(0);
  });
});
