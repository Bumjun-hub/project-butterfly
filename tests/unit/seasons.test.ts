import { DirectionalLight, HemisphereLight, Mesh, Sprite } from "three";
import { expect, it, vi } from "vitest";
import { createWorld } from "@/engine";
import { daylight } from "@/rendering/daylight";
import { createIslandScene } from "@/rendering/diorama";
import { landscape, seasonOf } from "@/rendering/landscape";

it("maps zero-based months and blends seasonal colours without replacing the terrain", () => {
  expect(Array.from({ length: 12 }, (_, i) => seasonOf(i))).toEqual([
    "겨울",
    "겨울",
    "봄",
    "봄",
    "봄",
    "여름",
    "여름",
    "여름",
    "가을",
    "가을",
    "가을",
    "겨울",
  ]);
  const model = createIslandScene();
  model.sync(landscape(createWorld(12345)));
  const meadow = model.scene.getObjectByName("meadow");
  if (!(meadow instanceof Mesh)) throw Error("Missing meadow");
  const geo = meadow.geometry;
  const green = () => geo.getAttribute("color").getY(0);
  const winter = green();
  model.season(2, false);
  expect(green()).toBe(winter);
  expect(model.blendSeason(0.2)).toBe(true);
  const between = green();
  expect(between).not.toBe(winter);
  expect(model.blendSeason(1)).toBe(false);
  expect(green()).not.toBe(between);
  model.season(11, true);
  expect(green()).toBe(winter);
  expect(meadow.geometry).toBe(geo);
  model.dispose();
});

it("cycles from noon to dusk, night, dawn and back in 32 active seconds", () => {
  const sun = new DirectionalLight();
  const sky = daylight(sun, new HemisphereLight());
  const advance = (dt: number, live = true) => sky.update("자동", false, dt, false, live);
  expect(advance(0).phase).toBe("낮");
  const noon = sun.intensity;
  expect(advance(8).phase).toBe("노을");
  expect(advance(11, false).phase).toBe("노을");
  expect(advance(8).phase).toBe("밤");
  expect(sun.intensity).toBeLessThan(noon);
  expect(advance(8).phase).toBe("새벽");
  expect(advance(8).phase).toBe("낮");
  expect(sun.intensity).toBeCloseTo(noon);
  expect(sky.update("밤", false, 0.1, false, false).changing).toBe(true);
  expect(sky.update("밤", false, 36, false, true).phase).toBe("밤");
  expect(sky.update("낮", true, 0, true, false).glow).toBe(0);
  expect(sun.intensity).toBeLessThan(noon);
  sky.dispose();
  sun.shadow.dispose();
});

it("removes lamps with the village and disposes the shared glow on teardown", () => {
  const model = createIslandScene();
  const plan = landscape(createWorld(12345));
  model.sync(plan);
  const lights = model.lighting;
  lights.update("밤", false, 0, true, false);
  const lamp = lights.lanterns.children[0];
  if (!(lamp instanceof Sprite) || !lamp.material.map) throw Error("Missing glow");
  const release = vi.spyOn(lamp.material.map, "dispose");
  expect(lights.pools.visible).toBe(true);
  model.sync({ ...plan, village: { ...plan.village, homes: 0 } });
  lights.update("밤", false, 0, true, false);
  expect(lights.lanterns.children).toHaveLength(0);
  expect(lights.pools.visible).toBe(false);
  model.dispose();
  expect(release).toHaveBeenCalledOnce();
});
