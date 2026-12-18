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
import type { LightMode, precipitation } from "./landscape";
import { hearth, type homes } from "./village";

// Feet follow the wooden deck, stair treads and the two lanes around the well.
function route(speed: number, offset: number, ...points: Point[]) {
  const curve = new CatmullRomCurve3(
    points.map((p) => new Vector3(...p)),
    false,
    "catmullrom",
    0.28,
  );
  const length = curve.getLength();
  return { curve, length, duration: length / speed, offset, points };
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
  route(
    0.65,
    0.66,
    [1.18, 0.03, 0.98],
    [1.87, 0.03, 0.87],
    [2.71, 0.03, 0.64],
    [3.26, 0.03, 0.76],
    [3.39, 0.03, 1.04],
  ),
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
    [0.43, 0.03, 1.58],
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
  route(0.62, 0.15, [2.77, 0.03, 2.82], [2.91, 0.03, 1.74], [2.85, 0.03, 1.12], [3.14, 0.03, 0.97]),
];
const colors = [0xc63620, 0x15717b, 0x2459a2, 0x298159, 0x9b3244, 0xdd6a1b, 0x6253a8, 0x186782].map(
  (c) => new Color(c),
);
const position = new Vector3(),
  tangent = new Vector3();
const ease = (n: number) => n * n * (3 - 2 * n);
export function walk(index: number, seconds: number) {
  const { curve, length, duration, offset } = element(paths, index);
  const rest = index === 2 || index === 1 ? 3.6 : 1.95,
    half = duration + rest;
  const t = (seconds + offset * half) % (2 * half);
  const returning = t >= half;
  const leg = t % half;
  const ramp = 0.38;
  const moving = Math.min(leg, duration);
  const distance =
    moving < ramp
      ? moving ** 2 / (2 * ramp)
      : moving > duration - ramp
        ? duration - ramp - (duration - moving) ** 2 / (2 * ramp)
        : moving - ramp / 2;
  const fraction = Math.min(1, distance / (duration - ramp));
  const stop = Math.max(0, leg - duration);
  const turn = ease(Math.max(0, (stop - rest + 0.68) / 0.68));
  const work =
    ease(Math.min(1, stop / 0.28)) * ease(Math.max(0, Math.min(1, (rest - 0.68 - stop) / 0.28)));
  const reach = work * (0.55 - 0.45 * Math.cos(stop * 6.2));
  const progress = returning ? 1 - fraction : fraction;
  sample(curve, progress);
  const yaw = Math.atan2(tangent.x, tangent.z) + Math.PI * ((returning ? 1 : 0) + turn);
  const weight = Math.min(1, Math.min(fraction, 1 - fraction) * duration * 6);
  const stride = Math.sin((fraction * length * tau) / 0.42) * weight;
  const load = returning ? 1 : 0;
  const shift = ease(Math.max(0, Math.min(1, (stop - 0.23) / 0.6)));
  return {
    x: position.x,
    y: position.y,
    z: position.z,
    yaw,
    stride,
    turn,
    work,
    reach,
    returning,
    load: returning ? 1 - shift : load + shift,
    progress,
    task: "",
  };
}

function sample(curve: CatmullRomCurve3, progress: number) {
  curve.getPointAt(progress, position);
  // Keep shoes above the flat plank tops despite spline overshoot between ramps.
  if (position.x >= -3.51 && position.x <= -1.89) position.y = 0.2;
  else if (position.z > 4.86)
    position.y = 0.124 - Math.min(9, Math.max(0, (position.z - 4.86) / 0.175 - 5)) * 0.068;
  else position.y = Math.max(0.03, position.y);
  curve.getTangentAt(progress, tangent);
}

export type Routine = {
  phase: Exclude<LightMode, "자동">;
  weather: ReturnType<typeof precipitation>;
};
const morning: Routine = { phase: "낮", weather: "clear" };
type Plot = ReturnType<typeof homes>[number];
function door(plot: Plot, side = 0): Point {
  const { x, z, yaw, size } = plot;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const across = -0.17 * size + side;
  const out = 0.43 * size + 0.16;
  return [x + across * c + out * s, 0.03, z - across * s + out * c];
}

// Each work route joins two short spurs at its village end. Retrace the
// current spur before changing destinations, even during rapid weather changes.
function routine(id: number, plots: Plot[]) {
  const job = element(paths, id);
  const reverse = id === 0 || id === 3 || id === 6;
  const hub = element(job.points, reverse ? job.points.length - 1 : 0);
  const homePaths: Point[][] = [
    [
      [-0.35, 0.03, 1.08],
      [-1.27, 0.03, 0.86],
    ],
    [
      [1.04, 0.03, 1.49],
      [1.12, 0.03, 0.62],
    ],
    [
      [1.01, 0.03, 1.55],
      [0.22, 0.03, 1.76],
      [0.14, 0.03, 2.5],
    ],
    [
      [-0.43, 0.03, 0.42],
      [0.2, 0.03, 0.27],
    ],
    [
      [0.54, 0.03, 2.42],
      [1.13, 0.03, 2.64],
    ],
    [
      [1.13, 0.03, 0.77],
      [2.68, 0.03, 0.42],
      [3.08, 0.03, -0.06],
    ],
    [
      [0.12, 0.03, 2.36],
      [-0.17, 0.03, 2.75],
    ],
    [[2.47, 0.03, 2.65]],
  ];
  const home = element(homePaths, id);
  const lot = element([0, 1, 2, null, 3, 4, 2, 3], id);
  if (lot !== null) home.push(door(element(plots, lot), id === 6 || id === 7 ? 0.35 : 0));
  const shelter = route(1, 0, hub, ...home);
  const seats: Record<number, Point> = {
    1: [hearth[0] + 0.56, 0.03, hearth[2]],
    2: [hearth[0] + 0.34, 0.03, hearth[2] + 0.44],
    4: [hearth[0] - 0.08, 0.03, hearth[2] + 0.6],
  };
  const seat = seats[id];
  const lane = 0.65 + id * 0.09;
  const fire =
    seat &&
    route(
      1,
      0,
      hub,
      ...(id === 2 ? [[1.06, 0.03, 1.65] as Point] : []),
      [lane, 0.03, 2.6],
      [lane + 0.14, 0.03, 3.75],
      [0.43, 0.03, 4.06],
      ...(id === 4 ? [[-0.16, 0.03, 4.49] as Point] : []),
      seat,
    );
  const half = job.duration + (id === 1 || id === 2 ? 3.6 : 1.95);
  const departure = ((reverse ? 3 : 2) - job.offset) * half;
  let clock = 0;
  let branch = job;
  let distance = 0;
  let onDuty = true;
  let yaw = walk(id, 0).yaw;
  let steps = 0;
  return (dt: number, { phase, weather }: Routine) => {
    const wet = weather !== "clear";
    const goal = wet || phase === "밤" ? shelter : phase === "노을" ? (fire ?? shelter) : job;
    if (onDuty && goal === job) {
      clock += dt;
      const pose = walk(id, clock);
      yaw +=
        Math.atan2(Math.sin(pose.yaw - yaw), Math.cos(pose.yaw - yaw)) * (1 - Math.exp(-dt * 14));
      pose.yaw = yaw;
      return pose;
    }
    if (onDuty) {
      branch = job;
      const { progress } = walk(id, clock);
      distance = (reverse ? 1 - progress : progress) * job.length;
      onDuty = false;
    }
    if (distance === 0) branch = goal;
    const outward = branch === goal && goal !== job;
    const speed = wet ? 1.85 : phase === "노을" ? 1.7 : 1.31;
    const before = distance;
    distance = Math.min(branch.length, Math.max(0, distance + (outward ? 1 : -1) * speed * dt));
    steps += Math.abs(distance - before);
    const backwards = branch === job && reverse;
    const progress = backwards ? 1 - distance / branch.length : distance / branch.length;
    sample(branch.curve, progress);
    const arrived = outward && distance === branch.length;
    const facing =
      arrived && goal === fire
        ? Math.atan2(hearth[0] - position.x, hearth[2] - position.z)
        : Math.atan2(tangent.x, tangent.z) + (outward === backwards ? Math.PI : 0);
    yaw += Math.atan2(Math.sin(facing - yaw), Math.cos(facing - yaw)) * (1 - Math.exp(-dt * 14));
    if (distance === 0 && goal === job) {
      clock = departure;
      onDuty = true;
    }
    let task = arrived ? "집 앞에서 쉬는 중" : "집으로 돌아가는 중";
    if (goal === job) task = "일터로 돌아가는 중";
    else if (goal === fire) task = arrived ? "모닥불에서 몸을 녹이는 중" : "모닥불로 가는 중";
    else if (wet) {
      const resting = weather === "snow" ? "눈을 피하는 중" : "비를 피하는 중";
      task = arrived ? resting : "처마 밑으로 대피 중";
    }
    const warmth = arrived && goal === fire ? 0.65 + 0.12 * Math.sin(clock * 3 + id) : 0;
    clock += dt;
    return {
      x: position.x,
      y: position.y,
      z: position.z,
      yaw,
      progress,
      task,
      stride: arrived ? 0 : Math.sin((steps * tau) / 0.42),
      turn: 0,
      work: warmth,
      reach: warmth * 0.25,
      returning: true,
      load: 0,
    };
  };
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
  const hoe = batch(
    "hoe",
    (m) => {
      m.box(0, -0.32, 0, 0.032, 0.48, 0.032, 0x704431);
      m.box(0, -0.34, 0.04, 0.108, 0.045, 0.118, 0x4e6870);
    },
    1,
  );
  const rod = batch(
    "rod",
    (m) => {
      m.box(0, -0.91, 0, 0.022, 0.83, 0.022, 0x794023);
      m.box(0, -0.94, 0, 0.028, 0.05, 0.028, 0xffcb56);
    },
    1,
  );
  const line = batch(
    "line",
    (m) => {
      m.box(0, -1, 0, 0.011, 1, 0.011, 0xeee2bb);
      m.cone(0, -1, 0, 0.046, 0.035, 0.095, 0xe34d22, 6);
    },
    1,
  );
  const bucket = batch(
    "bucket",
    (m) => {
      m.cone(0, -0.2, 0, 0.066, 0.084, 0.138, 0x98522f, 8);
      m.cone(0, -0.079, 0, 0.087, 0.087, 0.019, 0x544638, 8);
      m.cone(0, -0.058, 0, 0.075, 0.075, 0.008, 0x65c9ca, 8);
      for (const x of [-0.065, 0.065]) m.box(x, -0.07, 0, 0.016, 0.091, 0.017, 0x55402a);
      m.box(0, 0, 0, 0.14, 0.019, 0.018, 0x55402a);
    },
    1,
  );
  const root = new Object3D(),
    tool = new Object3D(),
    joint = new Object3D();
  const batches = [faces, shirts, arms, legs, baskets, shadows, hoe, rod, line, bucket];
  const poses: ReturnType<typeof walk>[] = [];
  for (let i = 0; i < count; i++) shirts.setColorAt(i, element(colors, i));
  const schedules: ReturnType<typeof routine>[] = [];
  function animate(delta: number, plots: Plot[], conditions: Routine = morning) {
    const people = Math.min(count, plots.length);
    schedules.length = people;
    poses.length = people;
    hoe.count = rod.count = line.count = bucket.count = 0;
    let loads = 0;
    for (let i = 0; i < people; i++) {
      schedules[i] ??= routine(i, plots);
      const pose = element(schedules, i)(delta, conditions);
      poses[i] = pose;
      const { x, y, z, yaw, stride, reach, work, returning, load } = pose;
      const fishing = i === 1 && !returning;
      const farming = i === 2 && !returning;
      root.position.set(x, y + 0.005, z);
      root.rotation.x = 0;
      root.rotation.y = yaw;
      root.updateMatrix();
      shadows.setMatrixAt(i, root.matrix);
      root.position.y += 0.018 * stride * stride;
      root.rotation.order = "YXZ";
      root.rotation.x = 0.04 + reach * (fishing ? 0.1 : 0.43);
      root.updateMatrix();
      faces.setMatrixAt(i, root.matrix);
      shirts.setMatrixAt(i, root.matrix);
      if (i === 0 || i === 1 || i === 2 || i === 5 || i === 7) {
        joint.position.set(0, 0, 0);
        joint.rotation.x = 0;
        joint.scale.setScalar(0.58 + 0.42 * load);
        joint.updateMatrix();
        baskets.setMatrixAt(loads++, joint.matrix.premultiply(root.matrix));
        joint.scale.setScalar(1);
      }
      for (let side = 0; side < 2; side++) {
        const sign = side === 0 ? -1 : 1;
        joint.position.set(0.046 * sign, 0.164, 0);
        joint.rotation.x = sign * stride * 0.64;
        joint.updateMatrix();
        legs.setMatrixAt(i * 2 + side, joint.matrix.premultiply(root.matrix));
        joint.position.set(0.106 * sign, 0.296, 0);
        joint.rotation.x = -sign * stride * 0.57 - work * 0.75 - reach * 0.43;
        if (side && fishing) joint.rotation.x = -0.35 - work * 1.37 + reach * 0.2;
        if (side && farming) joint.rotation.x = -0.38 - work * 1.65 + reach * 0.56;
        joint.updateMatrix();
        arms.setMatrixAt(i * 2 + side, joint.matrix.premultiply(root.matrix));
        if (!side) continue;
        if (farming && work > 0.01) {
          hoe.count = 1;
          tool.position.set(0, -0.16 * (1 - work), 0);
          tool.scale.setScalar(work);
          tool.updateMatrix();
          hoe.setMatrixAt(0, tool.matrix.premultiply(joint.matrix));
        }
        if (fishing && work > 0.01) {
          tool.position.set(0, -0.16, 0);
          tool.scale.setScalar(work);
          tool.updateMatrix();
          rod.count = line.count = 1;
          rod.setMatrixAt(0, tool.matrix.premultiply(joint.matrix));
          tool.position.set(0, -0.94, 0).applyMatrix4(tool.matrix);
          tool.scale.set(1, Math.max(0.01, tool.position.y + 0.93) * work, 1);
          tool.updateMatrix();
          line.setMatrixAt(0, tool.matrix);
        }
        if (i === 4 && !pose.task) {
          tool.position.set(0.062, -0.155, 0).applyMatrix4(joint.matrix);
          tool.scale.setScalar(0.84);
          tool.updateMatrix();
          bucket.count = 1;
          bucket.setMatrixAt(0, tool.matrix);
        }
      }
    }
    faces.count = shirts.count = shadows.count = people;
    legs.count = arms.count = people * 2;
    baskets.count = loads;
    for (const mesh of batches) mesh.instanceMatrix.needsUpdate = true;
  }
  return {
    group,
    poses,
    reset() {
      schedules.length = 0;
    },
    animate,
    dispose() {
      for (const mesh of batches) {
        mesh.dispose();
        mesh.geometry.dispose();
      }
    },
  };
}
