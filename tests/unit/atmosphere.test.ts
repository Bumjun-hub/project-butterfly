import { Points } from "three";
import { expect, it, vi } from "vitest";
import { createWorld } from "@/engine";
import { createIslandScene } from "@/rendering/diorama";
import { landscape, precipitation } from "@/rendering/landscape";

it("shows snow only in wet winters", () => {
  for (let month = 0; month < 12; month++) {
    expect(precipitation("clear", month)).toBe("clear");
    expect(precipitation("rain", month)).toBe([11, 0, 1].includes(month) ? "snow" : "rain");
  }
});

it("crossfades precipitation, freezes flames and rebuilds smoke with the village", () => {
  const model = createIslandScene();
  const plan = landscape(createWorld(0));
  model.sync(plan);
  const { group, update } = model.effects;
  const smoke = group.getObjectByName("smoke");
  const rain = group.getObjectByName("rain");
  const snow = group.getObjectByName("snow");
  const camp = group.getObjectByName("campfire");
  if (!(smoke instanceof Points && rain instanceof Points && snow && camp))
    throw Error("missing effect");
  const dispose = vi.spyOn(rain.geometry, "dispose");
  const release = vi.spyOn(smoke.geometry, "dispose");
  const count = () => smoke.geometry.getAttribute("position").count;
  const initial = count();
  expect(initial).toBeGreaterThan(0);
  expect(camp.visible).toBe(true);
  update("rain", 0, true, false);
  expect(rain.visible).toBe(true);
  expect(snow.visible).toBe(false);
  expect(update("snow", 0.1, false, true)).toBe(true);
  expect(rain.visible && snow.visible).toBe(true);
  expect(update("snow", 0.4, false, true)).toBe(false);
  expect(rain.visible).toBe(false);
  const heights = () => camp.children.map((child) => child.scale.y);
  const frozen = heights();
  update("snow", 0.1, false, false);
  expect(heights()).toEqual(frozen);
  update("snow", 0.1, false, true);
  expect(heights()).not.toEqual(frozen);
  model.sync({ ...plan, village: { ...plan.village, technology: 1 } });
  expect(count()).toBeGreaterThan(initial);
  expect(release).toHaveBeenCalledOnce();
  model.sync({ ...plan, village: { ...plan.village, homes: 0 } });
  expect(count()).toBe(0);
  expect(camp.visible).toBe(false);
  model.dispose();
  expect(dispose).toHaveBeenCalledOnce();
});
