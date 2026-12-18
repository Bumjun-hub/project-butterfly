import {
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Object3D,
  Vector3,
} from "three";
import { Facets, tau } from "./geometry";
import { type Landmark, landmarks } from "./landmarks";
import { head, type Routine } from "./residents";
import type { Lot } from "./village";

const coats: Record<Landmark, number> = {
  school: 0x185aa2,
  council: 0x922548,
  market: 0xe04821,
  smithy: 0x4a3846,
  water: 0x126597,
  post: 0x294c64,
  forest: 0x287747,
  lab: 0x138982,
  granary: 0xb46719,
};
const ivory = 0xffeec4,
  wood = 0x7e421f,
  iron = 0x384760,
  brass = 0xffad22,
  skin = 0xf3aa73;
type Position = { x: number; y: number; z: number; task: string };

// Offset from the player's camera heading and height above the work yard.
export const workplaceViews: Record<Landmark, [number, number]> = {
  school: [-40, 19],
  market: [69, 26],
  granary: [0, 13.15],
  council: [4, 26],
  lab: [-5, 28],
  smithy: [-46, 23],
  water: [12, 15],
  forest: [-12, 15],
  post: [-54, 18],
};

// Each profession shares the same head and a batch of articulated box parts.
export function workplaceCrew(material: Material) {
  const group = new Group();
  const positions = new Map<Landmark, Position>();
  const count = Object.keys(landmarks).length;
  const hat = new Facets();
  head(hat);
  const heads = new InstancedMesh(hat.finish(), material, count);
  const block = new Facets();
  block.box(0, -0.5, 0, 1, 1, 1, 0xffffff);
  const parts = new InstancedMesh(block.finish(), material, 32 * count);
  heads.name = "specialists";
  parts.name = "workplace-tools";
  parts.setColorAt(0, new Color());
  for (const mesh of [heads, parts]) {
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.receiveShadow = true;
    mesh.count = 0;
    group.add(mesh);
  }
  const root = new Object3D(),
    piece = new Object3D(),
    transform = new Matrix4();
  const color = new Color(),
    up = new Vector3(0, 1, 0),
    direction = new Vector3();
  function stamp(tint: number) {
    piece.updateMatrix();
    parts.setMatrixAt(parts.count, transform.multiplyMatrices(root.matrix, piece.matrix));
    parts.setColorAt(parts.count++, color.setHex(tint));
  }
  function box(
    tint: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    roll = 0,
    pitch = 0,
  ) {
    piece.position.set(x, y, z);
    piece.scale.set(w, h, d);
    piece.rotation.set(pitch, 0, roll);
    stamp(tint);
  }
  function arm(side: number, x: number, y: number, z: number) {
    const shoulder = side * 0.106;
    direction.set(x - shoulder, y - 0.294, z);
    piece.position.set((x + shoulder) / 2, (y + 0.294) / 2, z / 2);
    piece.scale.set(0.058, direction.length(), 0.061);
    piece.quaternion.setFromUnitVectors(up, direction.normalize());
    stamp(ivory);
    box(skin, x, y, z, 0.059, 0.06, 0.061);
  }
  function work(id: Landmark, t: number) {
    const wave = Math.sin(t * 3.2),
      lift = (1 + wave) * 0.5;
    switch (id) {
      case "smithy": {
        const hit = (1 + Math.cos(t * 5)) * 0.5;
        const y = 0.215 + 0.265 * hit;
        arm(-1, -0.1, 0.215, 0.146);
        arm(1, 0.12, y, 0.15);
        box(iron, 0.1, 0.083, 0.285, 0.135, 0.166, 0.124);
        box(iron, 0.1, 0.164, 0.285, 0.29, 0.06, 0.14);
        box(0xff681b, 0.104, 0.202, 0.289, 0.24, 0.023, 0.051);
        box(wood, 0.12, y + 0.018, 0.223, 0.03, 0.03, 0.22, 0, -hit * 0.74);
        box(iron, 0.12, y + 0.042 + hit * 0.064, 0.303 - hit * 0.03, 0.135, 0.095, 0.084);
        const flight = ((t * 5) / tau + 0.5) % 1;
        if (flight < 0.23)
          for (let j = 0; j < 4; j++) {
            const f = flight / 0.23;
            box(
              brass,
              0.12 + (j - 1.5) * 0.17 * f,
              0.24 + 0.22 * f * (2 - f),
              0.33 + 0.08 * f,
              0.024,
              0.042 * (1 - f),
              0.024,
              j,
            );
          }
        break;
      }
      case "market":
        arm(-1, -0.19, 0.28, 0.14);
        box(0xdb2c16, -0.19, 0.342, 0.14, 0.101, 0.1, 0.1, 0.3);
        box(0x67963a, -0.2, 0.405, 0.14, 0.054, 0.022, 0.027, -0.5);
        arm(1, 0.238 + 0.076 * Math.sin(t * 7), 0.44 + 0.057 * wave, 0.051);
        break;
      case "school":
        arm(-1, -0.113, 0.239, 0.16);
        for (const s of [-1, 1]) {
          box(0x273e91, -0.067 + s * 0.066, 0.26, 0.17, 0.136, 0.032, 0.173, s * 0.23, 0.42);
          box(ivory, -0.067 + s * 0.066, 0.28, 0.17, 0.127, 0.014, 0.16, s * 0.23, 0.42);
        }
        arm(1, 0.19, 0.31 + wave * 0.1, 0.12);
        box(wood, 0.254, 0.404 + wave * 0.12, 0.12, 0.023, 0.33, 0.023, -0.57 + wave * 0.32);
        break;
      case "council": {
        arm(-1, -0.105, 0.26, 0.16);
        box(ivory, 0, 0.257, 0.19, 0.29, 0.022, 0.182, 0, 0.18);
        const x = 0.06 + Math.sin(t * 7) * 0.057;
        arm(1, x, 0.326, 0.18);
        box(iron, x, 0.349, 0.18, 0.023, 0.178, 0.023, -0.42);
        box(0xe5d7a4, x + 0.044, 0.44, 0.18, 0.056, 0.114, 0.026, -0.42);
        break;
      }
      case "granary":
        for (const s of [-1, 1]) arm(s, s * 0.12, 0.235, 0.16);
        box(0xe1a23e, 0, 0.239, 0.188, 0.211, 0.2, 0.15, 0.05 * wave);
        box(wood, 0, 0.338, 0.188, 0.09, 0.027, 0.095);
        box(brass, 0, 0.37, 0.188, 0.121, 0.05, 0.1);
        break;
      case "post":
        arm(-1, -0.044, 0.376, 0.189);
        arm(1, 0.078, 0.348, 0.132);
        box(iron, 0, 0.386, 0.209, 0.066, 0.066, 0.28);
        box(brass, 0, 0.386, 0.345, 0.097, 0.095, 0.05);
        box(0x8acaff, 0, 0.386, 0.374, 0.067, 0.065, 0.01);
        break;
      case "lab":
      case "forest": {
        const watering = id === "forest";
        const y = watering ? 0 : 0.174;
        box(0xb45526, -0.137, y + 0.065, 0.19, 0.145, 0.13, 0.146);
        box(0x26733d, -0.137, y + 0.195, 0.19, 0.02, 0.14, 0.02);
        for (const s of [-1, 1])
          box(0x78bb2f, -0.137 + s * 0.046, y + 0.235, 0.19, 0.104, 0.042, 0.052, s * 0.52);
        if (watering) {
          arm(-1, -0.15, 0.144, 0.08);
          arm(1, 0.139, 0.29 + lift * 0.073, 0.17);
          box(0x398aa8, 0.123, 0.294 + lift * 0.07, 0.217, 0.15, 0.14, 0.13, lift * 0.8);
          box(iron, 0.012, 0.326, 0.217, 0.16, 0.039, 0.039, 0.7 * lift - 0.4);
          if (lift > 0.45)
            for (let j = 0; j < 3; j++) {
              const f = (t * 2 + j / 3) % 1;
              box(0x70dafa, -0.068 - f * 0.048, 0.31 - f * 0.16, 0.218, 0.018, 0.034, 0.018);
            }
        } else {
          arm(-1, -0.134, 0.19, 0.14);
          arm(1, 0.086, 0.255 + lift * 0.043, 0.16);
          box(wood, 0.066, 0.294 + lift * 0.043, 0.185, 0.028, 0.12, 0.03, -0.37);
          box(brass, 0.037, 0.382 + lift * 0.043, 0.185, 0.126, 0.126, 0.027, 0.12);
          box(0x9adfee, 0.037, 0.382 + lift * 0.043, 0.206, 0.087, 0.087, 0.021, 0.12);
        }
        break;
      }
      case "water": {
        const x = 0.12 * Math.sin(t * 2),
          y = 0.12 * Math.cos(t * 2);
        arm(-1, -0.105, 0.225, 0.14);
        arm(1, 0.094 + x, 0.26 + y, 0.156);
        box(brass, 0.094 + x, 0.26 + y, 0.2, 0.054, 0.054, 0.1);
        box(wood, 0.094, 0.26, 0.23, 0.04, 0.29, 0.037, -t * 2);
        box(iron, 0.094, 0.135, 0.26, 0.065, 0.27, 0.06);
        break;
      }
    }
  }
  let dutyTime = 0,
    last = 0;
  function update(
    lots: readonly (Lot | undefined)[],
    sites: ReadonlyMap<number, unknown>,
    seconds: number,
    conditions: Routine,
    staffed: readonly Landmark[],
  ) {
    const { weather, phase } = conditions;
    const resting = weather !== "clear" || phase === "밤" || phase === "노을";
    if (seconds === 0 || seconds < last) dutyTime = 0;
    else if (!resting) dutyTime += seconds - last;
    last = seconds;
    parts.count = heads.count = 0;
    positions.clear();
    for (let i = 0; i < lots.length; i++) {
      const lot = lots[i];
      if (!lot?.landmark) continue;
      const id = lot.landmark;
      if (sites.has(i)) {
        positions.set(id, { x: lot.x, y: 0.25, z: lot.z, task: "준공 후 배치 예정" });
        continue;
      }
      if (!staffed.includes(id)) {
        positions.set(id, { x: lot.x, y: 0.25, z: lot.z, task: "일손 부족" });
        continue;
      }
      const t = dutyTime + i * 0.97;
      const carry = id === "granary" && !resting;
      const step = carry ? Math.sin(t * 10) * Math.cos(t * 1.85) : 0;
      const dx =
        id === "water"
          ? 0.43
          : id === "lab"
            ? 0.69
            : id === "granary"
              ? 0.42 * Math.sin(t * 1.85)
              : 0;
      const dz = id === "post" ? 0.69 : id === "granary" ? 0.82 : id === "smithy" ? 0.79 : 0.733;
      const x = lot.x + dx * Math.cos(lot.yaw) + dz * Math.sin(lot.yaw);
      const z = lot.z - dx * Math.sin(lot.yaw) + dz * Math.cos(lot.yaw);
      const y = id === "post" ? 1.1 : 0.039;
      const task =
        weather === "rain"
          ? "비로 작업 중단"
          : weather === "snow"
            ? "눈으로 작업 중단"
            : resting
              ? "일과를 마치고 휴식 중"
              : landmarks[id].task;
      positions.set(id, { x, y, z, task });
      root.position.set(x, y + 0.016 * step * step, z);
      root.rotation.y =
        lot.yaw +
        (resting
          ? 0.09 * Math.sin(seconds + i)
          : id === "post"
            ? 0.96 * Math.sin(t * 1.1)
            : carry
              ? 1.3 * Math.tanh(4 * Math.cos(t * 1.85))
              : id === "lab" || id === "market" || id === "council"
                ? 0.44
                : -0.48);
      root.updateMatrix();
      piece.position.set(0, 0.008 * Math.sin(t * 3), 0);
      piece.scale.setScalar(id === "post" ? 0.85 : 1);
      piece.rotation.set(0.075 + 0.065 * Math.sin(t * 3), 0, 0);
      piece.updateMatrix();
      heads.setMatrixAt(heads.count++, transform.multiplyMatrices(root.matrix, piece.matrix));
      box(coats[id], 0, 0.227, 0, 0.192, 0.19, 0.148);
      for (const s of [-1, 1]) {
        box(iron, s * 0.048, 0.08, 0, 0.07, 0.156, 0.076, 0, step * s * 0.74);
        if (resting) arm(s, s * 0.124, 0.15, 0.061);
      }
      if (!resting) work(id, t);
    }
    group.visible = positions.size > 0 && heads.count > 0;
    if (group.visible) {
      heads.instanceMatrix.needsUpdate = parts.instanceMatrix.needsUpdate = true;
      if (parts.instanceColor) parts.instanceColor.needsUpdate = true;
    }
  }
  return {
    group,
    positions,
    update,
    dispose() {
      for (const mesh of [heads, parts]) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      group.clear();
      positions.clear();
    },
  };
}
