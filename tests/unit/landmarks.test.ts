import { Mesh } from "three";
import { expect, it, vi } from "vitest";
import { createWorld, encodeSave } from "@/engine";
import { createSession } from "@/features/world/session";
import { buildingsFor, builtLandmarks, landmarks, type Landmark } from "@/rendering/landmarks";
import { landscape } from "@/rendering/landscape";
import { createIslandScene } from "@/rendering/diorama";
import { settlement } from "@/rendering/village";

it("reconstructs only the active branch's buildings across save, fork and rewind", () => {
  const { getState } = createSession();
  const game = getState();
  const event = "0-2-harvest";
  const built = () => [...builtLandmarks(getState().history).keys()];
  game.configure("나래", "0");
  game.advance("next");
  game.choose(getState().world, event, "invalid");
  expect(built()).toEqual([]);
  game.choose(getState().world, event, "study");
  expect(built()).toEqual(["school"]);
  game.fork(event);
  expect(built()).toEqual([]);
  game.choose(getState().world, event, "share");
  expect(built()).toEqual(["granary"]);
  const saved = encodeSave(getState());
  game.checkout(0);
  expect(built()).toEqual(["school"]);
  game.advance("next");
  game.choose(getState().world, "0-5-market", "academy");
  expect(built()).toEqual(["school", "lab", "forest"]);
  expect(game.load(saved)).toBeNull();
  expect(built()).toEqual(["granary"]);
  game.restore(event);
  expect(built()).toEqual([]);
  game.choose(getState().world, event, "sell");
  expect(built()).toEqual(["market"]);
  expect(buildingsFor("harvest", "fair")).toEqual(["market", "granary"]);
  expect(buildingsFor("drought", "levy")).toEqual([]);
});

it("builds all public lots in stages, then merges the completed geometry", () => {
  const ids = Object.keys(landmarks) as Landmark[];
  expect(new Set(ids.map((id) => landmarks[id].lot)).size).toBe(ids.length);
  const world = createWorld(0),
    model = createIslandScene();
  model.sync(landscape(world));
  const plan = landscape(world, ids);
  model.sync(plan, true);
  const sites = model.scene.getObjectsByProperty("name", "construction");
  expect(sites.map((s) => s.userData.landmark).sort()).toEqual([...ids].sort());
  model.animate(0.5);
  expect(model.building).toBe(true);
  model.animate(2);
  expect(model.building).toBe(false);
  const village = model.scene.getObjectByName("village");
  if (!(village instanceof Mesh)) throw Error("missing village");
  const expected = settlement(world.seed, plan.village);
  expect(village.geometry.getAttribute("position").array).toEqual(
    expected.getAttribute("position").array,
  );
  expected.dispose();
  model.sync(plan, true);
  expect(model.building).toBe(false);
  model.dispose();
});

it("clears an occupied lot before construction and discards it on branch switch", () => {
  const model = createIslandScene();
  const world = createWorld(0);
  const city = { ...world, resources: { ...world.resources, population: 340 } };
  const original = landscape(city);
  model.sync(original);
  model.sync(landscape(city, ["school"]), true);
  const old = model.scene.getObjectByName("former-house");
  if (!(old instanceof Mesh)) throw Error("missing converted lot");
  const release = vi.spyOn(old.geometry, "dispose");
  model.animate(0.36);
  expect(old.scale.y).toBeCloseTo(old.scale.x / 2);
  model.sync(original);
  expect(release).toHaveBeenCalledOnce();
  expect(model.building).toBe(false);
  expect(model.scene.getObjectByName("former-house")).toBeUndefined();
  model.dispose();
});
