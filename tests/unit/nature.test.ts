import { InstancedMesh, MeshLambertMaterial, Matrix4, Vector3 } from "three";
import { expect, it, vi } from "vitest";
import { nature } from "@/rendering/nature";

it("moves the stream, waterfall, surf and flock, then freezes and resets their buffers", () => {
  const base = new MeshLambertMaterial();
  const world = nature(base);
  const water = world.group.getObjectByName("ripples");
  const birds = world.group.getObjectByName("gulls");
  if (!(water instanceof InstancedMesh && birds instanceof InstancedMesh))
    throw Error("missing nature");
  const origin = (mesh: InstancedMesh, i: number) => {
    const m = new Matrix4();
    mesh.getMatrixAt(i, m);
    return new Vector3().setFromMatrixPosition(m);
  };
  const start = birds.instanceMatrix.array.slice();
  const river = origin(water, 1),
    falls = origin(water, 36),
    sea = origin(water, 50);
  world.update(0.12, false, true, 0);
  expect(origin(water, 1).z).toBeGreaterThan(river.z);
  expect(origin(water, 36).y).toBeLessThan(falls.y);
  expect(origin(water, 50).x).toBeLessThan(sea.x);
  expect(birds.instanceMatrix.array).not.toEqual(start);
  const version = water.instanceMatrix.version;
  const frozen = birds.instanceMatrix.version;
  world.update(0, false, true, 1);
  expect(water.instanceMatrix.version).toBe(version);
  expect(birds.instanceMatrix.version).toBe(frozen);
  expect(birds.visible).toBe(false);
  world.update(0, true, false, 0);
  expect(birds.visible).toBe(true);
  expect(birds.instanceMatrix.array).toEqual(start);
  const release = [world.trees, water.geometry, birds.geometry, birds, water].map((o) =>
    vi.spyOn(o, "dispose"),
  );
  world.dispose();
  for (const spy of release) expect(spy).toHaveBeenCalledOnce();
  expect(world.group.children).toHaveLength(0);
  base.dispose();
});
