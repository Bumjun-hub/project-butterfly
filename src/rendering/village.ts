import { element, Facets, type Point, tau } from "./geometry";
import { type Landscape, sampler } from "./landscape";
import { landmarks, type Landmark } from "./landmarks";
import { publicBuilding } from "./public-buildings";

const timber = 0x70412b,
  plaster = 0xffdfaa,
  slate = 0x345668;
const plots: [number, number, number][] = [
  [-1.39, -0.24, 0.48],
  [2.04, -0.54, -0.45],
  [-0.64, 1.99, 0.33],
  [2.06, 1.87, -0.59],
  [3.4, -1.16, -0.1],
  [-4.13, 1.93, 0.65],
  [0.09, 3.37, -0.65],
  [-0.39, -2.11, -0.28],
  [1.96, -2.19, -0.55],
  [-4.19, -0.17, 0.12],
  [3.72, -2.54, -0.25],
  [0.49, 4.76, 0.11],
  [2.87, 3.92, -0.39],
  [-5.55, 0.21, 0.51],
  [-5.46, 2.16, -0.33],
  [5.07, -1.96, -0.35],
  [0.57, -3.42, 0.48],
  [-3.78, 3.15, 0.24],
];

export type BuildingPart = "base" | "frame" | "walls" | "roof";
export function house(m: Facets, roof: number, floors: number, level: number, part?: BuildingPart) {
  const h = 0.67 * floors;
  if (!part || part === "base") m.box(0, 0, 0, 1.07, 0.13, 0.89, 0x908472);
  if (!part || part === "frame") {
    for (const sign of [-1, 1])
      for (const side of [-1, 1])
        m.box(sign * 0.479, 0.11, side * 0.394, 0.06, h - 0.06, 0.06, timber);
    for (let i = 0; i < floors; i++) m.box(0, i * 0.67 + 0.62, 0, 1.045, 0.06, 0.865, timber);
  }
  if (!part || part === "walls") {
    m.box(0, 0.12, 0, 1, h - 0.12, 0.82, plaster);
    m.box(-0.17, 0.12, 0.42, 0.235, 0.44, 0.053, timber);
    for (let i = 0; i < floors; i++) {
      for (const x of [-0.51, 0.51]) m.box(x, i * 0.67 + 0.26, 0, 0.036, 0.25, 0.25, 0x364246);
      m.box(0.235, i * 0.67 + 0.27, 0.43, 0.24, 0.24, 0.055, 0x473930);
      m.box(0.235, i * 0.67 + 0.305, 0.46, 0.16, 0.16, 0.02, 0xffb235);
      m.lamp(0.235, i * 0.67 + 0.385, 0.49);
      for (const side of [-1, 1]) {
        m.box(0.53 * side, i * 0.67 + 0.3, 0, 0.01, 0.16, 0.16, 0xdd983f);
        m.lamp(0.55 * side, i * 0.67 + 0.38, 0);
      }
      if (i > 0) m.box(-0.23, i * 0.67 + 0.27, 0.43, 0.22, 0.24, 0.05, slate);
    }
  }
  if (!part || part === "roof") {
    for (const sign of [-1, 1]) {
      const z = sign * 0.41;
      m.tri(plaster, [-0.51, h, z], [0.51, h, z], [0, h + 0.54, z]);
      const eave = sign * 0.62;
      m.quad(
        roof,
        [eave, h - 0.04, -0.54],
        [eave, h - 0.04, 0.54],
        [0, h + 0.57, 0.54],
        [0, h + 0.57, -0.54],
      );
      m.box(eave, h - 0.09, 0, 0.055, 0.072, 1.1, timber);
    }
    m.box(0, h + 0.535, 0, 0.074, 0.074, 1.13, 0x8b472e);
    if (level > 0) {
      m.box(-0.32, h + 0.13, -0.18, 0.18, 0.54, 0.19, 0xb99a79);
      m.box(-0.32, h + 0.63, -0.18, 0.225, 0.085, 0.23, timber);
      m.chimney(-0.32, h + 0.715, -0.18);
    }
    if (level >= 2) m.box(0, h + 0.06, 0.425, 0.17, 0.17, 0.035, slate);
  }
}

function tower(m: Facets, height: number, color: number) {
  m.cone(0, 0.03, 0, 0.425, 0.33, height, 0xeed5a5, 8);
  m.cone(0, height - 0.39, 0, 0.36, 0.36, 0.09, timber, 8);
  for (let j = 0; j < 8; j++)
    m.place(0, height - 0.34, 0, (tau * j) / 8, 1, () =>
      m.box(0, 0, 0.318, 0.12, 0.24, 0.04, 0x3b3833),
    );
  m.cone(0, height, 0, 0.54, 0, 1.02, color, 8);
  m.cone(0, height + 0.98, 0, 0.048, 0.035, 0.58, 0xf6ce6c);
  m.tri(0xe4421e, [0, height + 1.55, 0], [0.61, height + 1.45, 0.06], [0, height + 1.29, 0]);
}

function mill(m: Facets) {
  m.cone(0, 0, 0, 0.55, 0.34, 1.69, 0xffedc8, 10);
  m.cone(0, 1.64, 0, 0.53, 0, 0.61, 0xb64726, 10);
  m.box(0, 0, 0.49, 0.26, 0.46, 0.065, timber);
  m.box(0, 1.39, 0.55, 0.22, 0.22, 0.16, timber);
}
export function sails(m: Facets) {
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.55;
    const p = (r: number, w: number): [number, number, number] => [
      r * Math.cos(a) - w * Math.sin(a),
      r * Math.sin(a) + w * Math.cos(a),
      0,
    ];
    m.quad(timber, p(0, -0.035), p(1.17, -0.035), p(1.17, 0.035), p(0, 0.035));
    m.quad(0xfff4d0, p(0.28, 0.035), p(1.16, 0.035), p(1.16, 0.26), p(0.28, 0.18));
  }
}

function fields(m: Facets, advanced: boolean) {
  for (let i = 0; i < (advanced ? 3 : 2); i++) {
    m.place(3.8 + i * 1.08, 0.025, 2.11 - i * 0.32, 0.28, 1, () => {
      m.box(0, 0, 0, 1.05, 0.04, 2.36, 0x956338);
      for (let j = 0; j < 10; j++) {
        const z = j * 0.226 - 1;
        m.box(0, 0.04, z, 1, 0.025, 0.175, i === 1 ? 0xb07f50 : 0xbf8953);
      }
      for (const x of [-0.48, 0.48]) m.box(x, 0, 1.18, 0.072, 0.36, 0.07, timber);
      m.box(0, 0.2, 1.18, 1.08, 0.06, 0.055, 0xc08a54);
    });
  }
}

export function crops(m: Facets) {
  for (let row = 0; row < 10; row++) {
    const z = row * 0.226 - 1;
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.142,
        height = 0.13 + ((row * 5 + i * 3) % 7) * 0.01;
      m.box(x, 0, z, 0.117, height, 0.104, (i + row) % 3 === 0 ? 0xd3bd92 : 0xf8e9c9);
      m.cone(x, height, z, 0.083, 0.039, 0.066, 0xfff9ea, 5);
    }
  }
}

function supplies(m: Facets, stored: boolean) {
  for (const x of stored ? [] : [2.32, 2.67, 3.02]) {
    m.cone(x, 0, 3.25, 0.151, 0.15, 0.315, 0x985434, 8);
    m.cone(x, 0.215, 3.25, 0.16, 0.16, 0.04, 0x453939, 8);
    m.cone(x, 0.315, 3.25, 0.139, 0.139, 0.016, 0xd49b58, 8);
  }
  for (const x of [-4.76, -4.28, -3.8, -3.32]) m.box(x, 0, 2.81, 0.075, 0.39, 0.075, timber);
  for (const y of [0.13, 0.285]) m.box(-4.04, y, 2.81, 1.56, 0.067, 0.06, 0xbc804f);
}

export function homes(seed: number, v: Landscape["village"]) {
  const random = sampler(seed ^ 0x923267);
  const roofs = [0xc04c27, 0xe67638, 0xab3b24, 0xd65525, 0xad5831];
  return plots.slice(0, v.homes).map(([x, z, yaw], i) => {
    // Consume both samples for every lot, including lots that unlock slate roofs.
    const roof = element(roofs, Math.floor(random() * roofs.length));
    return {
      x,
      z,
      yaw,
      color: v.technology >= 2 && i % 3 === 0 ? slate : roof,
      floors:
        v.age === "urban" ? 2 + (i % 3 === 0 ? 1 : 0) : v.technology >= 2 && i % 2 === 0 ? 2 : 1,
      size: 0.74 + random() * 0.18,
    };
  });
}
export type Lot = ReturnType<typeof homes>[number] & { landmark?: Landmark };
export function villageLots(houses: Lot[], buildings: readonly Landmark[]) {
  const lots: (Lot | undefined)[] = houses.slice();
  if (houses.length)
    for (const landmark of buildings) {
      const { lot } = landmarks[landmark];
      const [x, z, yaw] = element(plots, lot);
      lots[lot] = { x, z, yaw, size: 1, color: slate, floors: 1, landmark };
    }
  return lots;
}
export function buildLot(m: Facets, plot: Lot, level: number, part?: BuildingPart) {
  if (plot.landmark) publicBuilding(m, plot.landmark, part);
  else house(m, plot.color, plot.floors, level, part);
}
export const hearth: Point = [-0.59, 0.04, 4.02];

export const streetLamps = [
  [-3.55, 0.54],
  [-1.77, 1.45],
  [1.1, 1.36],
  [1.94, 4.64],
  [3.15, 0.03],
] as const;

export interface Building {
  name: string;
  x: number;
  z: number;
  landmark?: Landmark;
  lot?: number;
  floors?: number;
  start: number;
  end: number;
}
export function settlement(
  seed: number,
  v: Landscape["village"],
  active?: ReadonlyMap<number, unknown>,
  lights?: Point[],
  chimneys?: Point[],
  buildings?: Building[],
) {
  const m = new Facets(lights, chimneys);
  // Ranges refer to the non-indexed triangles in the shared village mesh.
  let start = 0;
  function record(name: string, x: number, z: number) {
    buildings?.push({ name, x, z, start, end: m.triangleCount });
    start = m.triangleCount;
  }
  const urban = v.age === "urban",
    advanced = v.age !== "settlement";
  if (v.homes > 0) {
    supplies(m, v.buildings.includes("granary"));
    for (const [x, z] of streetLamps) {
      m.box(x, 0, z, 0.06, 0.62, 0.06, timber);
      m.box(x, 0.62, z, 0.145, 0.18, 0.145, 0xffcb60);
      m.cone(x, 0.8, z, 0.15, 0.035, 0.12, slate, 4);
      m.lamp(x, 0.71, z);
    }
    for (const [i, plot] of villageLots(homes(seed, v), v.buildings).entries()) {
      if (!plot) continue;
      const { x, z, yaw, size } = plot;
      start = m.triangleCount;
      if (!active?.has(i)) m.place(x, 0, z, yaw, size, () => buildLot(m, plot, v.technology));
      buildings?.push({
        name: plot.landmark ? landmarks[plot.landmark].name : `주택 ${i + 1}호`,
        x,
        z,
        ...(plot.landmark ? { landmark: plot.landmark } : {}),
        lot: i,
        floors: plot.floors,
        start,
        end: m.triangleCount,
      });
    }
    start = m.triangleCount;
    m.place(0.26, 0, -0.43, 0.24, 1.25, () =>
      house(m, v.scholars ? slate : 0xc34122, advanced ? 2 : 1, 2),
    );
    m.place(0.74, 0, -0.94, 0, 1, () =>
      tower(m, urban ? 3.25 : advanced ? 2.55 : 1.79, v.scholars ? 0x26788a : 0x36556a),
    );
    record("마을 회관", 0.26, -0.43);
    m.cone(0.41, 0.04, 1.11, 0.35, 0.35, 0.18, 0x9d8666, 9);
    m.cone(0.41, 0.22, 1.11, 0.26, 0.26, 0.02, 0x4eabb3, 9);
    if (v.community) {
      for (const x of [-0.52, 0.52]) m.box(0.41 + x, 0, 1.13, 0.053, 1, 0.053, timber);
      for (let i = 0; i < 6; i++)
        m.box(0.41 + (i - 2.5) * 0.19, 0.97, 1.13, 0.19, 0.1, 0.72, i % 2 ? 0xd34622 : 0xffebc2);
    }
    record("광장 우물", 0.41, 1.11);
    fields(m, advanced);
    record("경작지", 4.34, 1.95);
    if (advanced) m.place(5.14, 0.01, -0.47, -0.35, 1, () => mill(m));
    if (advanced) record("풍차", 5.14, -0.47);
    if (urban || v.outpost) m.place(-5.91, 0, 1.32, 0, 0.77, () => tower(m, 1.73, 0x925333));
    if (urban || v.outpost) record("강변 망루", -5.91, 1.32);
    if (v.technology >= 3) m.place(1.1, 0, -2.45, 0, 0.72, () => tower(m, 2.48, slate));
    if (v.technology >= 3) record("북쪽 탑", 1.1, -2.45);
  }
  return m.finish();
}

function tree(m: Facets, j: number, canopy: number) {
  m.cone(0, 0, 0, 0.105, 0.073, 0.62, 0x705036, 5);
  if (j % 6 === 0) {
    m.cone(0, 0.31, 0, 0.29, 0.47, 0.46, canopy > 11 ? 0xc78326 : 0xb56b22, 7);
    m.cone(0, 0.77, 0, 0.47, 0.22, 0.46, canopy > 11 ? 0xf0b532 : 0xd09326, 7);
  } else {
    const shade = canopy > 7 ? (j % 2 ? 0x1b694b : 0x286046) : 0x756535;
    m.cone(0, 0.24, 0, 0.44, 0, 0.93, shade, 7);
    const pine = j % 2 === 1;
    m.cone(0, 0.61, 0, 0.36, 0, 0.85, canopy > 7 ? (pine ? 0x307e57 : 0x328356) : 0x9d813d, 7);
    m.cone(0, 0.96, 0, 0.26, 0, 0.74, canopy > 7 ? (pine ? 0x459250 : 0x579949) : 0xc2943a, 7);
  }
}

export function woodland(seed: number, canopy: number) {
  const m = new Facets(),
    random = sampler(seed ^ 0x71ff1);
  // Fixed clearings leave the same building lots and paths open in every era.
  const groves = [
    [6.61, -0.5],
    [5.57, -2.74],
    [-6.6, -0.7],
    [-5.33, 3.22],
    [0.27, -4.47],
    [3.73, -3.48],
    [-3.93, -1.25],
    [-3.05, 4.03],
    [4.68, 3.72],
    [6.44, 1.28],
    [-6.62, 1.47],
    [2.39, -3.46],
    [-0.49, -3.51],
    [-0.35, 4.79],
    [-1.55, -1.69],
  ] as const;
  for (let j = 0; j < canopy * 5; j++) {
    const [cx, cz] = element(groves, j % groves.length);
    const a = j * 2.414 + random() * 0.9,
      r = 0.15 + Math.sqrt(Math.floor(j / groves.length)) * 0.34;
    const x = cx + Math.cos(a) * r,
      z = cz + Math.sin(a) * r;
    if ((x / 7.44) ** 2 + (z / 5.27) ** 2 > 1) continue;
    if (plots.some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.71)) continue;
    if (x > 3 && x < 6.61 && z > -0.96 && z < 3.46) continue;
    if (x > -3.1 && x < -1.05 && z > 2.5) continue;
    const size = 0.47 + random() * 0.65;
    const [marketX, marketZ] = element(plots, landmarks.market.lot);
    if (Math.abs(x - marketX) < 0.91 && z > marketZ && z < marketZ + 1.55) continue;
    // Keep the work yards of the waterworks and nursery clear.
    if (Math.hypot(x + 3.24, z - 3.78) < 0.95 || Math.hypot(x + 5.7, z - 2.94) < 0.85) continue;
    if (Math.hypot(x - hearth[0], z - hearth[2]) < 0.93) continue;
    m.place(x, 0, z, a, size, () => tree(m, j, canopy));
    m.cone(x - 0.22, 0.01, z + 0.18, 0.21, 0.105, 0.23, j % 2 ? 0x719643 : 0x507b37, 5);
    m.cone(x + 0.18, 0.01, z + 0.17, 0.12, 0.07, 0.18, 0x68813e, 5);
  }
  return m.finish();
}
