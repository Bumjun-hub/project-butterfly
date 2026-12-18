import { InstancedMesh } from "three";
import { expect, it, vi } from "vitest";
import { createWorld } from "@/engine";
import { createIslandScene } from "@/rendering/diorama";
import { landscape } from "@/rendering/landscape";
import { landmarks, type Landmark } from "@/rendering/landmarks";

const world = createWorld(12345);
const ids = Object.keys(landmarks) as Landmark[];
const day = { phase: "낮", weather: "clear" } as const;
function crew() {
  const model = createIslandScene();
  const heads = model.scene.getObjectByName("specialists");
  const parts = model.scene.getObjectByName("workplace-tools");
  if (!(heads instanceof InstancedMesh && parts instanceof InstancedMesh))
    throw Error("missing crew");
  return { model, heads, parts };
}
it("staffs completed buildings once and releases crews on rewind and disposal", () => {
  const { model, heads, parts } = crew();
  const first = landscape(world);
  model.sync(first);
  expect(heads.count).toBe(0);
  model.sync(landscape(world, ids), true);
  model.animate(1, day);
  expect(heads.count).toBe(0);
  expect(model.workplaces.get("school")?.task).toContain("준공");
  model.animate(1.5, day);
  expect(heads.count).toBe(ids.length);
  expect(parts.count).toBeLessThanOrEqual(parts.instanceMatrix.count);
  expect(model.poses.length).toBe(first.village.homes);
  model.sync(landscape(world, ids), true);
  expect(heads.count).toBe(ids.length);
  model.sync(landscape(world, ["post"]));
  expect([...model.workplaces.keys()]).toEqual(["post"]);
  expect(heads.count).toBe(1);
  model.sync(first);
  expect(heads.count).toBe(0);
  expect(model.workplaces.size).toBe(0);
  const release = vi.spyOn(parts.geometry, "dispose");
  model.dispose();
  expect(release).toHaveBeenCalledOnce();
});
it.each(ids)(
  "animates %s on duty and puts down equipment at night and during precipitation",
  (id) => {
    const { model, heads, parts } = crew();
    model.sync(landscape(world, [id]));
    const pose = () => parts.instanceMatrix.array.slice(0, parts.count * 16);
    const initial = pose();
    model.animate(0.18, day);
    expect(heads.count).toBe(1);
    expect(model.workplaces.get(id)?.task).toBe(landmarks[id].task);
    expect(pose()).not.toEqual(initial);
    expect(pose().every(Number.isFinite)).toBe(true);
    const working = pose();
    model.animate(0, day);
    expect(pose()).toEqual(working);
    for (const condition of [
      { phase: "밤", weather: "clear" },
      { phase: "낮", weather: "rain" },
      { phase: "새벽", weather: "snow" },
    ] as const) {
      model.animate(0.1, condition);
      expect(model.workplaces.get(id)?.task).not.toBe(landmarks[id].task);
      expect(pose().length).toBeLessThan(working.length);
    }
    model.animate(0.04, day);
    expect(model.workplaces.get(id)?.task).toBe(landmarks[id].task);
    model.dispose();
  },
);
