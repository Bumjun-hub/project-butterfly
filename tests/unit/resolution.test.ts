import { expect, it } from "vitest";
import { adaptiveResolution } from "@/rendering/resolution";

it("ignores isolated stalls, backs off on sustained misses and recovers gradually", () => {
  const budget = adaptiveResolution();
  const scale = () => budget.scale(1920, 960, 1);
  const frames = (count: number, ms: number) => {
    for (let i = 0; i < count; i++) budget.sample(ms, true);
  };
  frames(1, 150);
  frames(9, 16);
  expect(scale()).toBe(1);
  frames(10, 33);
  expect(scale()).toBeCloseTo(0.8);
  frames(10, 66);
  expect(scale()).toBeCloseTo(0.512);
  frames(149, 20);
  expect(scale()).toBeCloseTo(0.512);
  frames(1, 20);
  expect(scale()).toBeCloseTo(0.64);
  expect(budget.sample(16, false)).toBe(true);
  expect(scale()).toBe(1);
});

it("bounds high-DPI buffers and preserves narrow-screen detail under load", () => {
  const budget = adaptiveResolution();
  expect(budget.scale(3840, 2160, 2) ** 2 * 3840 * 2160).toBeCloseTo(2_200_000);
  expect(budget.scale(390, 844, 3)).toBe(1.75);
  for (let i = 0; i < 100; i++) budget.sample(90, true);
  expect(budget.scale(390, 844, 3)).toBe(1);
  expect(budget.scale(1920, 960, 1) ** 2 * 1920 * 960).toBeCloseTo(480_000);
});
