import {
  AdditiveBlending,
  CircleGeometry,
  Color,
  DataTexture,
  type DirectionalLight,
  Group,
  type HemisphereLight,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  Float32BufferAttribute,
  Sprite,
  SpriteMaterial,
} from "three";
import type { Point } from "./geometry";
import type { LightMode } from "./landscape";
import { streetLamps } from "./village";

type Phase = Exclude<LightMode, "자동">;
const tones = {
  낮: [0xffe2b1, 2.46, 0xe0efff, 1.82, 0x927557, 0],
  노을: [0xffa451, 2.32, 0xcaaedd, 1.52, 0xa66466, 0.6],
  밤: [0x779fff, 1.08, 0x789def, 1.14, 0x51517f, 1],
  새벽: [0xffb18d, 1.65, 0xa9befe, 1.6, 0x9c7092, 0.36],
} as const;
const hours = { 낮: 12, 노을: 18, 밤: 0, 새벽: 6 };
const stops: [number, Phase][] = [
  [0, "밤"],
  [3, "밤"],
  [6, "새벽"],
  [9, "낮"],
  [15, "낮"],
  [18, "노을"],
  [21, "밤"],
  [24, "밤"],
];

// The light cycle is independent of calendar speed. Freeze on pause and while reading an event.
export function daylight(sun: DirectionalLight, sky: HemisphereLight) {
  const lanterns = new Group();
  lanterns.name = "lanterns";
  const pools = new Group();
  pools.visible = false;
  const circle = new CircleGeometry(0.84, 18);
  const colors = new Float32BufferAttribute(
    new Float32Array(circle.getAttribute("position").count * 3),
    3,
  );
  colors.setXYZ(0, 1, 0.32, 0.035);
  circle.setAttribute("color", colors);
  const spill = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  for (const [x, z] of streetLamps) {
    const pool = new Mesh(circle, spill);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x, 0.032, z);
    pools.add(pool);
  }
  const pixels = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 4096; i++) {
    const x = ((i % 64) - 31.5) / 32,
      y = (Math.floor(i / 64) - 31.5) / 32;
    const falloff = Math.max(0, 1 - Math.hypot(x, y));
    const core = Math.max(Math.abs(x), Math.abs(y)) < 0.1;
    pixels.set(core ? [255, 206, 96, 255] : [255, 132, 28, 193 * falloff ** 3], i * 4);
  }
  const glow = new DataTexture(pixels, 64, 64);
  glow.magFilter = LinearFilter;
  glow.needsUpdate = true;
  const material = new SpriteMaterial({
    map: glow,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  function place(points: Point[]) {
    lanterns.clear();
    for (const p of points) {
      const lamp = new Sprite(material);
      lamp.position.set(...p);
      lamp.scale.setScalar(1.42);
      lanterns.add(lamp);
    }
  }

  material.opacity = 0;
  lanterns.visible = false;
  let hour = 12;
  let mode: LightMode = "자동";
  let rain = false;
  let remaining = 0;
  const tint = new Color();
  const cloud = new Color(0xafceff);
  const diffuse = new Color(),
    ambient = new Color(),
    ground = new Color();
  function update(next: LightMode, rainy: boolean, seconds: number, snap: boolean, live: boolean) {
    if (next !== mode || rain !== rainy) remaining = 0.65;
    mode = next;
    rain = rainy;
    if (mode !== "자동") hour = hours[mode];
    else if (live) hour = (hour + seconds * 0.75) % 24;
    if (snap) remaining = 0;
    const blend = remaining ? Math.min(1, seconds / remaining) : 1;
    remaining = Math.max(0, remaining - seconds);

    const index = stops.findIndex(([time]) => time > hour);
    const [start, from] = stops[index - 1] ?? [0, "밤"];
    const [end, to] = stops[index] ?? [24, "밤"];
    const t = (hour - start) / (end - start);
    const mix = t * t * (3 - 2 * t);
    const a = tones[from],
      b = tones[to];
    const amount = (i: 1 | 3 | 5) => a[i] + (b[i] - a[i]) * mix;
    const shade = (out: Color, i: 0 | 2 | 4) => out.setHex(a[i]).lerp(tint.setHex(b[i]), mix);
    shade(diffuse, 0);
    shade(ambient, 2);
    if (rainy) {
      diffuse.lerp(cloud, 0.4);
      ambient.lerp(cloud, 0.18);
    }
    sun.color.lerp(diffuse, blend);
    sky.color.lerp(ambient, blend);
    sky.groundColor.lerp(shade(ground, 4), blend);
    sun.intensity += (amount(1) * (rainy ? 0.65 : 1) - sun.intensity) * blend;
    sky.intensity += (amount(3) - sky.intensity) * blend;
    material.opacity += (amount(5) - material.opacity) * blend;
    lanterns.visible = material.opacity > 0.01;
    pools.visible = lanterns.visible && lanterns.children.length > 0;
    spill.opacity = material.opacity * 0.4;
    const phase = mix < 0.5 ? from : to;
    // Give the dock crew time to reach the fire before heading home.
    const routinePhase = mode === "자동" && hour >= 19.5 && hour < 22 ? "노을" : phase;
    return { phase, routinePhase, glow: material.opacity, changing: remaining > 0 };
  }
  return {
    lanterns,
    pools,
    place,
    update,
    reset() {
      hour = 12;
    },
    dispose() {
      lanterns.clear();
      pools.clear();
      circle.dispose();
      spill.dispose();
      material.dispose();
      glow.dispose();
    },
  };
}
