import { element, Facets, ring, tau, type Point } from "./geometry";
import { sampler } from "./landscape";

const sea = -0.95;
const stone = [0x867665, 0x97836d, 0xb69b7a, 0x786c64, 0xa2947f];
function mountain(m: Facets, random: () => number, height: number) {
  const foot = ring(11, (a) => [
    Math.cos(a) * (1.8 + random() * 0.7),
    -0.08,
    Math.sin(a) * (1.3 + random() * 0.7),
  ]);
  const ridge = foot.map(
    ([x, , z]): Point => [x * 0.59 + 0.15, height * (0.26 + random() * 0.18), z * 0.58],
  );
  const snow = ridge.map(
    ([x, , z]): Point => [x * 0.45 + 0.17, height * (0.58 + random() * 0.2), z * 0.46],
  );
  m.join(foot, ridge, (i) => element([0x627151, 0x718055, 0x858168, 0x5c7056], i % 4));
  m.join(ridge, snow, (i) => element([0x78817d, 0x918e7d, 0x717979, 0x999389, 0x64716c], i % 5));
  m.cap(snow, [0.45, height, -0.1], (i) => (i % 3 ? 0xe5efdf : 0xc0d2d0));
}

function ribbon(m: Facets, path: [number, number][], width: number, y: number, color: number) {
  let previous: [Point, Point] | undefined;
  path.forEach(([x, z], i) => {
    const [ax, az] = element(path, Math.max(i - 1, 0)),
      [bx, bz] = element(path, Math.min(i + 1, path.length - 1));
    const k = (width * 0.5) / Math.hypot(bx - ax, bz - az);
    const dx = (bz - az) * k,
      dz = (ax - bx) * k;
    const sides: [Point, Point] = [
      [x + dx, y, z + dz],
      [x - dx, y, z - dz],
    ];
    if (previous) m.quad(color, previous[0], previous[1], sides[1], sides[0]);
    previous = sides;
  });
}

function river(m: Facets) {
  const bends: [number, number][] = [
    [-3.3, -3.2],
    [-2.45, -1.75],
    [-2.85, -0.65],
    [-2.55, 0.25],
    [-2.7, 1],
    [-2.34, 2.45],
    [-1.48, 3.4],
    [-1.3, 4.13],
    [-1.72, 5.1],
    [-1.72, 6.1],
  ];
  ribbon(m, bends, 1.01, 0.027, 0xceb578);
  ribbon(m, bends, 0.79, 0.036, 0x73dbcc);
  ribbon(m, bends, 0.57, 0.047, 0x2fa6ac);
  for (const [x, z] of [
    [-3.22, -0.48],
    [-2.08, 0.14],
    [-3.08, 1.55],
    [-1.86, 2.37],
    [-1.84, 3.68],
    [-0.94, 4.54],
    [-2.05, 4.86],
  ] as const) {
    m.cone(x, 0, z, 0.16, 0.092, 0.18, 0x958469, 5);
    m.cone(x + 0.14, 0, z + 0.1, 0.09, 0.06, 0.09, 0xb3a882, 5);
  }
  for (let i = 0; i < 9; i++) {
    const x = -2.12 + i * 0.09;
    m.box(x, sea, 6.09, 0.093, 1.01, 0.14 + (i % 3) * 0.05, i % 3 === 0 ? 0xa2ebe0 : 0x49bbc0);
    m.cone(x, sea + 0.01, 6.27, 0.19, 0, (i % 3) * 0.05 + 0.05, 0xb7f5e0);
  }
  // Timber footbridge.
  for (let i = 0; i < 12; i++)
    m.box(-3.46 + i * 0.14, 0.09, 0.97, 0.132, 0.105, 0.82, i % 3 ? 0x996041 : 0xbc8351);
  for (const z of [0.6, 1.34]) {
    for (const x of [-3.43, -1.96]) m.box(x, 0, z, 0.09, 0.53, 0.09, 0x674130);
    m.box(-2.69, 0.39, z, 1.55, 0.065, 0.07, 0xaf7140);
  }
}

function sailboat(m: Facets) {
  const hull = (level: number, size: number) =>
    ring(8, (a) => [Math.cos(a) * size, level, Math.sin(a) * size * 0.39]);
  m.join(hull(0, 0.53), hull(0.27, 0.86), 0x6c4134);
  m.cap(hull(0.27, 0.86), [0, 0.28, 0], 0xb77c48);
  m.box(0, 0.25, 0, 0.045, 1.56, 0.045, 0x654131);
  m.tri(0xffefbf, [-0.02, 1.68, 0], [-0.73, 0.45, 0], [-0.02, 0.42, 0.13]);
  m.tri(0xd35633, [0.055, 1.55, 0], [0.055, 0.48, 0.09], [0.64, 0.45, 0]);
  m.tri(0xf3b544, [0, 1.84, 0], [0.42, 1.73, 0], [0, 1.64, 0]);
}

function harbor(m: Facets) {
  for (let i = 0; i < 18; i++) {
    const z = 4.86 + i * 0.175;
    const y = 0.12 - Math.min(9, Math.max(0, i - 5)) * 0.068;
    m.box(1.58, y - 0.11, z, 1.08, 0.11, 0.17, i % 2 ? 0xad7247 : 0xc48a58);
    if (i % 4 === 1)
      for (const x of [1.1, 2.06]) {
        m.cone(x, sea, z, 0.075, 0.075, y - sea + 0.19, 0x704535);
        m.cone(x, y + 0.19, z, 0.08, 0.08, 0.04, 0xe1bd7b);
      }
  }
  m.place(3.19, sea, 7.31, -0.55, 1.09, () => sailboat(m));
  m.place(-7.96, sea, 3.89, 0.54, 0.86, () => sailboat(m));
}

function coastline(seed: number) {
  const random = sampler(seed ^ 0x7329a1d);
  return ring(64, (a) => {
    const scale = 1 + 0.044 * Math.sin(a * 5) + 0.034 * Math.sin(a * 9 + 0.6) + 0.04 * random();
    return [Math.cos(a) * 7.74 * scale, 0, Math.sin(a) * 5.46 * scale];
  });
}
export function terrain(seed: number) {
  const m = new Facets(),
    random = sampler(seed ^ 0x742a2);
  const edge = coastline(seed);
  const band = (w: number, h: number, jitter = 0) =>
    edge.map(([x, , z]): Point => [x * w, h + random() * jitter, z * w]);
  const lip = band(1.01, -0.21, 0.11),
    cliffs = band(1.05, -0.8, 0.42),
    sand = band(1.085, -0.88, 0.07),
    beach = band(1.13, sea);
  m.join(lip, edge, 0x79934b);
  m.join(cliffs, lip, (i) => element(stone, i % stone.length));
  m.join(sand, cliffs, (i) => element(stone, (i + 3) % stone.length));
  m.join(beach, sand, 0xe5c27e);
  // Shallow bands and interrupted foam lines meet the transparent sea.
  let inner = beach;
  for (const [w, color] of [
    [1.142, 0xbce9c7],
    [1.19, 0x55bba9],
    [1.25, 0x379993],
    [1.3, 0x288384],
    [1.34, 0x237475],
    [1.38, 0x206368],
  ] as const) {
    const outer = band(w, sea).map(([x, y, z]): Point => {
      const jitter = 1 + random() * (w < 1.15 ? 0.004 : 0.027);
      return [x * jitter, y, z * jitter];
    });
    m.join(outer, inner, color);
    inner = outer;
  }
  for (let i = 0; i < 380; i++) {
    const a = random() * tau,
      r = 1.02 + random() * 0.38;
    const x = 8.5 * Math.cos(a) * r,
      z = 6.15 * Math.sin(a) * r;
    m.tri(
      i % 3 ? 0x76cfc6 : 0xf6ffdf,
      [x, sea + 0.014, z],
      [x + 0.04, sea + 0.014, z + 0.052],
      [x + 0.09 + random() * 0.38, sea + 0.014, z],
    );
  }
  for (let i = 0; i < 47; i++) {
    const a = random() * tau,
      x = 8.18 * Math.cos(a),
      z = 5.93 * Math.sin(a);
    if (z > 4 && x > -3 && x < 3) continue;
    m.cone(
      x,
      sea,
      z,
      0.18 + random() * 0.44,
      0.08 + random() * 0.16,
      0.15 + random() * 0.58,
      element(stone, i % 5),
      5,
    );
  }
  m.place(-5.65, 0, -1.93, 1, 0.72, () => mountain(m, random, 2.9));
  m.place(-3.84, 0, -3.08, 0, 1, () => mountain(m, random, 3.92));
  m.place(-1.96, 0, -3.9, 0, 0.73, () => mountain(m, random, 3.08));
  m.place(3.06, 0, -3.99, 0, 0.77, () => mountain(m, random, 2.87));
  ribbon(
    m,
    [
      [-5.7, 1.56],
      [-4.19, 0.98],
      [-2.2, 0.98],
      [-0.2, 1.12],
      [1.86, 0.76],
      [3.3, 0.3],
      [5.54, -0.5],
    ],
    0.47,
    0.012,
    0xe0b876,
  );
  ribbon(
    m,
    [
      [1.54, 5.21],
      [1.56, 3.68],
      [0.64, 2.55],
      [0.41, 1.28],
      [0.39, -0.4],
      [1.02, -1.91],
      [1.64, -3.42],
    ],
    0.48,
    0.016,
    0xe0b876,
  );
  ribbon(
    m,
    [
      [0.35, 2.32],
      [-0.96, 2.66],
      [-2.1, 2.14],
    ],
    0.28,
    0.02,
    0xd6b070,
  );
  m.cone(0.38, 0.012, 1.02, 0.96, 0.97, 0.018, 0xe4c088, 12);
  river(m);
  harbor(m);
  return m.finish();
}

export function meadow(seed: number, canopy: number) {
  const m = new Facets(),
    edge = coastline(seed);
  const colors =
    canopy < 6
      ? [0xb39058, 0xc5a864, 0xb99c58, 0xc8ab68]
      : canopy < 12
        ? [0xa3a549, 0xaab451, 0x989d45, 0xbaba5a]
        : [0x88a34c, 0x8da953, 0x8ba84f, 0x95af50];
  const random = sampler(seed ^ 0x13556);
  const tint = () => element(colors, Math.floor(random() * 4));
  let outer = edge;
  for (const radius of [0.82, 0.65, 0.49, 0.31, 0.15]) {
    const inner = edge.map(([x, , z]): Point => {
      const r = radius + random() * 0.11;
      return [x * r, 0, z * r];
    });
    m.join(outer, inner, tint);
    outer = inner;
  }
  m.cap(outer, [0, 0, 0], tint);
  for (let i = 0; i < 670; i++) {
    const a = random() * tau,
      r = Math.sqrt(random()) * 0.93;
    const x = 7.74 * r * Math.cos(a),
      z = 5.46 * r * Math.sin(a);
    m.tri(
      i % 4 ? 0x74883e : 0xdacf68,
      [x, 0.005, z],
      [x + 0.045, 0.005, z + 0.064],
      [x + 0.08 + random() * 0.13, 0.005, z],
    );
  }
  return m.finish();
}
