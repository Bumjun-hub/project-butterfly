import { expect, it } from "vitest";
import { createWorld } from "@/engine";
import { createIslandScene } from "@/rendering/diorama";
import { landscape } from "@/rendering/landscape";
import type { Routine } from "@/rendering/residents";
import { hearth, homes } from "@/rendering/village";

it("gives the dock crew time to gather and return during an automatic day", () => {
  const model = createIslandScene();
  model.sync(landscape(createWorld(12345)));
  let gathered = 0;
  let home = false;
  for (let i = 0; i < 800; i++) {
    const sky = model.lighting.update("자동", false, 0.04, false, true);
    model.animate(0.04, { phase: sky.routinePhase, weather: "clear" });
    if (model.poses.filter((p) => p.task.includes("몸을 녹이는")).length === 3) gathered++;
    if (model.poses.every((p) => p.task === "집 앞에서 쉬는 중")) home = true;
  }
  expect(gathered).toBeGreaterThan(15);
  expect(home).toBe(true);
  expect(model.poses.every((p) => !p.task)).toBe(true);
  model.dispose();
});

it("retraces work and evening paths without jumps when the weather interrupts a trip", () => {
  const model = createIslandScene();
  const plan = landscape(createWorld(12345));
  const village = { ...plan.village, homes: 18 };
  model.sync({ ...plan, village });
  let maxStep = 0;
  function run(phase: Routine["phase"], weather: Routine["weather"], frames: number) {
    for (let frame = 0; frame < frames; frame++) {
      const before = model.poses.slice();
      model.animate(0.04, { phase, weather });
      model.poses.forEach((p, i) => {
        const last = before[i];
        if (!last) throw Error("missing resident");
        maxStep = Math.max(maxStep, Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z));
      });
    }
  }
  run("낮", "clear", 100);
  run("노을", "clear", 40);
  run("노을", "rain", 15);
  run("노을", "clear", 180);
  const group = model.poses.filter((p) => p.task.includes("몸을 녹이는"));
  expect(group).toHaveLength(3);
  for (const p of group) {
    expect(Math.hypot(p.x - hearth[0], p.z - hearth[2])).toBeCloseTo(0.56, 1);
    expect(p.work).toBeGreaterThan(0);
    for (const lot of homes(plan.seed, village)) {
      expect(Math.hypot(p.x - lot.x, p.z - lot.z)).toBeGreaterThan(0.66);
    }
  }
  run("밤", "clear", 180);
  expect(model.poses.every((p) => p.task === "집 앞에서 쉬는 중" && p.stride === 0)).toBe(true);
  run("새벽", "clear", 100);
  expect(model.poses.every((p) => !p.task)).toBe(true);
  run("낮", "rain", 1);
  expect(model.poses.every((p) => p.task === "처마 밑으로 대피 중")).toBe(true);
  run("낮", "rain", 160);
  expect(model.poses.every((p) => p.task === "비를 피하는 중")).toBe(true);
  run("노을", "snow", 1);
  expect(model.poses.every((p) => p.task === "눈을 피하는 중")).toBe(true);
  run("낮", "clear", 15);
  run("밤", "clear", 5);
  run("낮", "clear", 150);
  expect(model.poses.every((p) => !p.task)).toBe(true);
  expect(maxStep).toBeLessThan(0.1);
  model.sync(plan);
  expect(model.poses).toHaveLength(6);
  expect(model.poses.every((p) => !p.task)).toBe(true);
  model.dispose();
});
