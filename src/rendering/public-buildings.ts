import { type Facets, tau } from "./geometry";
import type { Landmark } from "./landmarks";
import type { BuildingPart } from "./village";

const wood = 0x744029,
  cream = 0xffe3a9,
  gold = 0xffbc37,
  dark = 0x324256;
const roofs: Record<Landmark, number> = {
  school: 0x246593,
  lab: 0x278a83,
  market: 0xc73b21,
  granary: 0xb04722,
  forest: 0x23694e,
  smithy: 0x454758,
  council: 0x923647,
  post: 0x884828,
  water: 0x227893,
};

export function publicBuilding(m: Facets, id: Landmark, part?: BuildingPart) {
  const roof = roofs[id];
  const height = id === "post" ? 1.76 : id === "market" ? 0.64 : 0.84;
  if (!part || part === "base") m.box(0, 0, 0, 1.13, 0.12, 0.91, 0x918476);
  if (!part || part === "frame") {
    for (const x of [-0.47, 0.47])
      for (const z of [-0.35, 0.35]) m.box(x, 0.1, z, 0.072, height - 0.09, 0.072, wood);
    m.box(0, height - 0.06, 0, 1.07, 0.09, 0.86, wood);
  }
  if (!part || part === "walls") {
    if (id === "market") {
      m.box(0, 0.12, 0.24, 1, 0.24, 0.31, wood);
      for (let i = 0; i < 5; i++) {
        const color = i % 2 ? 0xd9381a : 0x9ecc35;
        m.box((i - 2) * 0.19, 0.31, 0.24, 0.17, 0.08, 0.31, 0xf3b84f);
        m.cone((i - 2) * 0.19, 0.38, 0.24, 0.088, 0.04, 0.088, color, 6);
      }
      m.lamp(0, 0.54, 0.29);
    } else if (id === "post") {
      m.box(0, 1.03, 0.54, 1.09, 0.07, 0.75, wood);
      for (const x of [-0.5, 0.5]) m.box(x, 1.08, 0.865, 0.055, 0.24, 0.055, wood);
      m.box(0, 1.26, 0.865, 1.09, 0.043, 0.043, wood);
      for (const y of [0.22, 0.54, 0.86]) m.box(0, y, 0.35, 1, 0.07, 0.06, wood);
      m.box(0, 0.91, 0, 1.08, 0.19, 0.87, cream);
      m.lamp(0, 1.16, 0.34);
    } else {
      m.box(0, 0.12, 0, 0.93, 0.66, 0.71, id === "forest" || id === "granary" ? 0xb06b39 : cream);
      m.box(0, 0.12, 0.365, 0.26, 0.45, 0.036, wood);
      for (const x of [-0.32, 0.32]) {
        m.box(x, 0.32, 0.37, 0.18, 0.25, 0.045, dark);
        m.box(x, 0.36, 0.4, 0.124, 0.17, 0.022, gold);
        m.lamp(x, 0.45, 0.414);
      }
      if (id === "school" || id === "council") {
        m.box(0, 0.1, 0.49, 1.11, 0.08, 0.27, 0xd5b078);
        for (const x of [-0.48, -0.21, 0.21, 0.48]) m.box(x, 0.18, 0.54, 0.075, 0.6, 0.074, cream);
        m.box(0, 0.72, 0.5, 1.14, 0.085, 0.22, roof);
      }
      if (id === "granary") {
        for (const x of [-0.23, 0, 0.23]) {
          m.cone(x, 0.09, 0.52, 0.115, 0.1, 0.21, 0xe69925, 7);
          m.cone(x, 0.3, 0.52, 0.1, 0.028, 0.08, gold, 7);
        }
      }
      if (id === "water") {
        for (let i = 0; i < 10; i++) {
          const a = (tau * i) / 10;
          const p = (r: number, w: number): [number, number, number] => [
            r * Math.cos(a) - w * Math.sin(a),
            0.47 + r * Math.sin(a) + w * Math.cos(a),
            0.48,
          ];
          m.quad(wood, p(0, -0.024), p(0.37, -0.024), p(0.37, 0.024), p(0, 0.024));
          m.box(0.34 * Math.cos(a), 0.43 + 0.34 * Math.sin(a), 0.48, 0.11, 0.09, 0.19, 0xbe7935);
        }
        m.box(0, 0.41, 0.56, 0.13, 0.13, 0.08, gold);
      }
      if (id === "smithy") {
        m.box(0, 0.12, 0.4, 0.38, 0.41, 0.22, dark);
        m.box(0, 0.15, 0.52, 0.28, 0.24, 0.04, 0xff4713);
        m.box(0, 0.15, 0.55, 0.17, 0.15, 0.03, gold);
        m.lamp(0, 0.26, 0.58);
      }
      if (id === "forest")
        for (const x of [-0.53, 0.53]) {
          m.cone(x, 0.12, 0.4, 0.17, 0.12, 0.18, wood);
          m.cone(x, 0.28, 0.4, 0.24, 0, 0.52, 0x59953a);
        }
    }
  }
  if (part && part !== "roof") return;
  if (id === "market") {
    for (let i = 0; i < 8; i++) {
      const x = (i - 4) * 0.15,
        c = i % 2 ? cream : roof;
      for (const z of [-0.54, 0.54]) {
        m.quad(c, [x, 0.96, 0], [x + 0.15, 0.96, 0], [x + 0.15, height, z], [x, height, z]);
        m.box(x + 0.075, height - 0.125, z, 0.15, 0.13, 0.045, c);
      }
    }
    return;
  }
  if (id === "granary" || id === "council" || id === "lab") {
    m.cone(0, height, 0, 0.76, 0.29, 0.34, roof, 8);
    if (id === "granary") {
      m.cone(0, 1.18, 0, 0.26, 0.24, 0.24, cream, 8);
      m.cone(0, 1.42, 0, 0.34, 0, 0.28, roof, 8);
    } else {
      m.cone(0, 1.18, 0, 0.29, 0.21, 0.22, cream, 8);
      m.cone(0, 1.4, 0, 0.33, 0.15, 0.2, roof, 8);
      m.cone(0, 1.6, 0, 0.09, 0, 0.21, gold, 6);
    }
  } else {
    for (const z of [-0.54, 0.54]) {
      m.quad(
        roof,
        [-0.62, height, z],
        [0.62, height, z],
        [0.62, height + 0.46, 0],
        [-0.62, height + 0.46, 0],
      );
      m.box(0, height - 0.05, z, 1.23, 0.065, 0.06, wood);
    }
    for (const x of [-0.58, 0.58])
      m.tri(cream, [x, height, -0.54], [x, height, 0.54], [x, height + 0.46, 0]);
    m.box(0, height + 0.43, 0, 1.28, 0.06, 0.084, wood);
  }
  if (id === "school") {
    for (const x of [-0.15, 0.15]) m.box(x, 1.25, 0, 0.045, 0.36, 0.05, wood);
    m.cone(0, 1.34, 0, 0.12, 0.055, 0.21, gold);
    m.cone(0, 1.56, 0, 0.29, 0, 0.32, roof, 6);
  }
  if (id === "smithy") {
    m.box(0.32, 0.83, -0.13, 0.24, 0.94, 0.24, 0x8c4932);
    m.box(0.32, 1.71, -0.13, 0.29, 0.09, 0.29, dark);
    m.chimney(0.32, 1.8, -0.13);
  }
  if (id === "post" || id === "council") {
    const top = id === "post" ? 2.69 : 2.3;
    m.box(0, top - 0.54, 0, 0.04, 0.54, 0.04, wood);
    m.tri(roof, [0, top, 0], [0.47, top - 0.12, 0.05], [0, top - 0.25, 0]);
  }
}
