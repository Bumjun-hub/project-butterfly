import {
  CatmullRomCurve3,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  type Material,
  Object3D,
  Vector3,
} from "three";
import { element, Facets, type Point, tau } from "./geometry";

// Feet follow the wooden deck, stair treads and the two lanes around the well.
function route(speed: number, offset: number, ...points: Point[]) {
  const curve = new CatmullRomCurve3(
    points.map((p) => new Vector3(...p)),
    false,
    "catmullrom",
    0.28,
  );
  const length = curve.getLength();
  return { curve, length, duration: length / speed, offset };
}
const paths = [
  route(
    0.71,
    0.34,
    [-5.04, 0.03, 1.17],
    [-3.77, 0.03, 1.13],
    [-3.51, 0.2, 1.12],
    [-1.89, 0.2, 1.12],
    [-1.64, 0.03, 1.14],
    [-0.46, 0.03, 1.19],
    [-0.15, 0.03, 1.57],
  ),
  route(
    0.61,
    0.74,
    [0.67, 0.03, 1.76],
    [0.81, 0.03, 2.52],
    [1.72, 0.03, 3.65],
    [1.72, 0.03, 4.68],
    [1.72, 0.124, 4.87],
    [1.72, 0.124, 5.73],
    [1.72, -0.48, 7.31],
    [1.72, -0.48, 7.65],
  ),
  route(0.66, 0.57, [1.17, 0.03, 0.98], [1.87, 0.03, 0.87], [3.3, 0.03, 0.42], [4.53, 0.03, -0.02]),
  route(
    0.56,
    1.5,
    [-4.9, 0.03, 0.92],
    [-3.76, 0.03, 0.83],
    [-3.51, 0.2, 0.83],
    [-1.89, 0.2, 0.83],
    [-1.64, 0.03, 0.85],
    [-0.45, 0.03, 0.89],
  ),
  route(
    0.69,
    0.08,
    [0.07, 0.03, 2.42],
    [0.52, 0.03, 2.64],
    [1.39, 0.03, 3.75],
    [1.4, 0.03, 4.67],
    [1.4, 0.124, 4.87],
    [1.4, 0.124, 5.59],
  ),
  route(
    0.65,
    1.38,
    [0.95, 0.03, 1.44],
    [1.09, 0.03, 0.79],
    [1.85, 0.03, 0.58],
    [3.24, 0.03, 0.14],
    [4.35, 0.03, -0.22],
  ),
  route(
    0.58,
    0.6,
    [-1.46, 0.03, 2.42],
    [-0.93, 0.03, 2.69],
    [0.16, 0.03, 2.38],
    [0.27, 0.03, 1.67],
  ),
  route(0.62, 0.15, [2.77, 0.03, 2.82], [2.81, 0.03, 1.74], [2.72, 0.03, 0.86], [3.14, 0.03, 0.59]),
];
const colors = [0xc63620, 0x15717b, 0x2459a2, 0x298159, 0x9b3244, 0xdd6a1b, 0x6253a8, 0x186782].map(
  (c) => new Color(c),
);
const position = new Vector3(),
  tangent = new Vector3();
const ease = (n: number) => n * n * (3 - 2 * n);
export function walk(index: number, seconds: number) {
  const { curve, length, duration, offset } = element(paths, index);
  const rest = 0.85,
    half = duration + rest;
  const t = (seconds + offset * half) % (2 * half);
  const returning = t >= half;
  const leg = t % half;
  const fraction = Math.min(1, leg / duration);
  const turn = ease(Math.max(0, (leg - duration) / rest));
  const progress = returning ? 1 - fraction : fraction;
  curve.getPointAt(progress, position);
  // Keep shoes above the flat plank tops despite spline overshoot between ramps.
  if (position.x >= -3.51 && position.x <= -1.89) position.y = 0.2;
  else if (position.z > 4.78)
    position.y =
      0.124 - Math.min(9, Math.max(0, Math.round((position.z - 4.86) / 0.175) - 5)) * 0.068;
  else position.y = Math.max(0.03, position.y);
  curve.getTangentAt(progress, tangent);
  const yaw = Math.atan2(tangent.x, tangent.z) + Math.PI * ((returning ? 1 : 0) + turn);
  const weight = Math.min(1, Math.min(fraction, 1 - fraction) * duration * 6);
  const stride = Math.sin((fraction * length * tau) / 0.42) * weight;
  return { x: position.x, y: position.y, z: position.z, yaw, stride, turn };
}

export function head(m: Facets) {
  m.box(0, 0.31, 0, 0.153, 0.154, 0.15, 0xf4ae76);
  m.box(0, 0.39, -0.025, 0.167, 0.08, 0.14, 0x50362a);
  for (const side of [-1, 1]) m.box(side * 0.038, 0.375, 0.077, 0.018, 0.019, 0.009, 0x392c25);
  m.cone(0, 0.442, 0, 0.169, 0.146, 0.026, 0xdf9233, 9);
  m.cone(0, 0.468, 0, 0.125, 0.065, 0.076, 0xffd06b, 9);
  m.box(0, 0.165, 0, 0.18, 0.036, 0.14, 0x603725);
}
export function arm(m: Facets) {
  m.box(0, -0.124, 0, 0.063, 0.137, 0.071, 0xffefc1);
  m.box(0, -0.176, 0, 0.058, 0.06, 0.061, 0xe99761);
}
export function residents(material: Material) {
  const group = new Group();
  const count = paths.length;
  function batch(name: string, build: (m: Facets) => void, max = count) {
    const m = new Facets();
    build(m);
    const mesh = new InstancedMesh(m.finish(), material, max);
    mesh.name = name;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  const faces = batch("residents", head);
  const shirts = batch("coats", (m) => m.cone(0, 0.138, 0, 0.114, 0.088, 0.196, 0xffffff, 7));
  const arms = batch("arms", arm, count * 2);
  const legs = batch(
    "legs",
    (m) => {
      m.box(0, -0.143, 0, 0.064, 0.148, 0.075, 0x583d31);
      m.box(0, -0.164, 0.014, 0.072, 0.05, 0.105, 0x392f2c);
    },
    count * 2,
  );
  const baskets = batch("baskets", (m) => {
    m.cone(0, 0.18, -0.135, 0.087, 0.114, 0.157, 0x975328, 7);
    m.cone(0, 0.318, -0.135, 0.119, 0.119, 0.026, 0xffc35a, 7);
    m.cone(0, 0.344, -0.135, 0.094, 0.052, 0.056, 0xf0b63c, 7);
  });
  const shadows = batch("footprints", (m) => m.cone(0, 0, 0, 0.155, 0.15, 0.003, 0x886941, 10));
  const root = new Object3D(),
    joint = new Object3D();
  const batches = [faces, shirts, arms, legs, baskets, shadows];
  for (let i = 0; i < count; i++) shirts.setColorAt(i, element(colors, i));
  function animate(seconds: number, homes: number) {
    const people = Math.min(count, homes);
    let loads = 0;
    for (let i = 0; i < people; i++) {
      const { x, y, z, yaw, stride, turn } = walk(i, seconds);
      root.position.set(x, y + 0.005, z);
      root.rotation.x = 0;
      root.rotation.y = yaw;
      root.updateMatrix();
      shadows.setMatrixAt(i, root.matrix);
      root.position.y += 0.018 * stride * stride;
      root.rotation.x = 0.04 + 0.15 * Math.sin(turn * Math.PI);
      root.updateMatrix();
      faces.setMatrixAt(i, root.matrix);
      shirts.setMatrixAt(i, root.matrix);
      if (i % 3 === 1 || i === 2) baskets.setMatrixAt(loads++, root.matrix);
      for (let side = 0; side < 2; side++) {
        const sign = side === 0 ? -1 : 1;
        joint.position.set(0.046 * sign, 0.164, 0);
        joint.rotation.x = sign * stride * 0.64;
        joint.updateMatrix();
        legs.setMatrixAt(i * 2 + side, joint.matrix.premultiply(root.matrix));
        joint.position.set(0.106 * sign, 0.296, 0);
        joint.rotation.x = -sign * stride * 0.57;
        joint.updateMatrix();
        arms.setMatrixAt(i * 2 + side, joint.matrix.premultiply(root.matrix));
      }
    }
    faces.count = shirts.count = shadows.count = people;
    legs.count = arms.count = people * 2;
    baskets.count = loads;
    for (const mesh of batches) mesh.instanceMatrix.needsUpdate = true;
  }
  return {
    group,
    animate,
    dispose() {
      for (const mesh of batches) {
        mesh.dispose();
        mesh.geometry.dispose();
      }
    },
  };
}
