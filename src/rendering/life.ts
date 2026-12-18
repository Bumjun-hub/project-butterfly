import { Color, Group, type Material, Mesh, MeshLambertMaterial } from "three";
import { Facets } from "./geometry";
import type { Landscape } from "./landscape";
import { arm, head, residents, type Routine } from "./residents";
import { sailboat } from "./terrain";
import { workplaceCrew } from "./workers";
import { type BuildingPart, homes, buildLot, villageLots, type Lot, sails, crops } from "./village";

type Plot = ReturnType<typeof homes>[number];
function mesh(material: Material, build: (m: Facets) => void) {
  const m = new Facets();
  build(m);
  const object = new Mesh(m.finish(), material);
  object.receiveShadow = true;
  return object;
}
function phase(t: number, start: number, end: number) {
  const p = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return p * p * (3 - 2 * p);
}

const finish = 2.37;
const teardown = 0.72;
function construction(
  material: Material,
  plot: Lot,
  level: number,
  initial: number,
  oldFloors = 0,
  replacing?: { plot: Lot; level: number },
) {
  const { x, z, yaw, size, floors } = plot;
  const site = new Group();
  site.name = "construction";
  if (plot.landmark) site.userData.landmark = plot.landmark;
  site.position.set(x, 0, z);
  site.rotation.y = yaw;
  site.scale.setScalar(size);
  const former = replacing && mesh(material, (m) => buildLot(m, replacing.plot, replacing.level));
  if (former && replacing) {
    former.name = "former-house";
    former.position.set(x, 0, z);
    former.rotation.y = yaw;
    former.scale.setScalar(replacing.plot.size);
  }
  function part(name: BuildingPart) {
    const piece = mesh(material, (m) => buildLot(m, plot, level, name));
    piece.name = name;
    site.add(piece);
    return piece;
  }
  const base = part("base");
  const frame = part("frame"),
    walls = part("walls"),
    roof = part("roof");
  const props = mesh(material, (m) => {
    for (let i = 0; i < 3; i++)
      m.box(-0.23, 0.01 + i * 0.072, 0.584, 0.68, 0.069, 0.122, i % 2 ? 0x96552e : 0xd68943);
    for (const side of [-1, 1]) {
      m.box(side * 0.596, 0.005, -0.28, 0.055, 0.84, 0.055, 0x874d2c);
      m.box(side * 0.596, 0.59, -0.28, 0.06, 0.1, 0.91, 0xe9a04f);
    }
  });
  const worker = new Group();
  worker.position.set(0.27, 0.035, 0.668);
  worker.rotation.y = Math.PI;
  worker.scale.setScalar(1 / size);
  const body = mesh(material, (m) => {
    head(m);
    m.cone(0, 0.14, 0, 0.11, 0.088, 0.19, 0xc4461d);
    for (const side of [-1, 1]) m.box(side * 0.052, 0, 0, 0.073, 0.16, 0.083, 0x3e3937);
    m.box(-0.11, 0.146, 0, 0.061, 0.16, 0.07, 0xffefbb);
  });
  const mallet = mesh(material, (m) => {
    arm(m);
    m.box(0, -0.16, 0.046, 0.036, 0.036, 0.22, 0x733d20);
    m.box(0, -0.16, 0.16, 0.1, 0.07, 0.085, 0x485667);
  });
  mallet.position.set(0.11, 0.287, 0);
  worker.add(body, mallet);
  site.add(props, worker);
  const dust = mesh(material, (m) => {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      m.cone(
        0.57 * Math.sin(a),
        0.06 + (i % 3) * 0.052,
        0.51 * Math.cos(a),
        0.118,
        0.045,
        0.135,
        0xf5d5a1,
        5,
      );
    }
  });
  site.add(dust);
  let progress = initial;
  function animate(delta: number, removing: boolean) {
    progress += removing ? -delta : delta;
    if (former) {
      former.visible = progress < 0;
      former.scale.y = former.scale.x * (1 - phase(progress, -teardown, 0));
    }
    const t = Math.max(0, progress);
    const foundation = phase(t, 0, 0.17);
    base.scale.y = Math.max(0.001, foundation);
    site.visible = t > 0;
    const rise = phase(t, 0.08, 0.7),
      fill = phase(t, 0.72, 1.46),
      cap = phase(t, 1.5, 1.97);
    frame.scale.y = 0.06 + rise * 0.94;
    walls.visible = fill > 0;
    walls.scale.y = Math.max(0.01, fill);
    roof.visible = cap > 0;
    roof.scale.setScalar(0.002 + 0.998 * cap);
    roof.position.y = (1 - cap) * (0.67 * floors + 0.4);
    if (oldFloors) {
      const height = oldFloors + (floors - oldFloors) * phase(t, 0.15, 1.92);
      base.scale.y = 1;
      frame.scale.y = walls.scale.y = height / floors;
      roof.position.y = (height - floors) * 0.67;
      roof.scale.setScalar(1);
      walls.visible = roof.visible = site.visible = true;
    }
    props.scale.y = Math.max(0.001, phase(t, 0, 0.34) * (1 - phase(t, 1.65, 1.95)));
    props.visible = t < 1.95;
    const swing = Math.sin(11 * t);
    worker.rotation.x = 0.08 + 0.15 * swing;
    mallet.rotation.x = -1.22 + 0.89 * swing;
    worker.scale.setScalar(Math.max(0.001, phase(t, 0, 0.27) * (1 - phase(t, 1.86, 2.23))) / size);
    worker.visible = t < 2.23;
    const puff = phase(t, 1.87, 2.37);
    dust.visible = puff > 0 && puff < 1;
    dust.scale.set(1 + puff * 0.35, Math.max(0.001, Math.sin(puff * Math.PI)), 1 + puff * 0.35);
    dust.position.y = puff * 0.27;
    return removing ? t <= 0 : t >= finish;
  }
  return {
    site,
    former,
    animate,
    plot,
    level,
    oldFloors,
    get progress() {
      return progress;
    },
    dispose() {
      former?.geometry.dispose();
      former?.removeFromParent();
      site.traverse((node) => {
        if (node instanceof Mesh) node.geometry.dispose();
      });
      site.removeFromParent();
    },
  };
}

export function villageLife(material: Material) {
  const group = new Group();
  const people = residents(material);
  const crew = workplaceCrew(material);
  group.add(crew.group);
  const leaves = new MeshLambertMaterial({ vertexColors: true });
  const bed = mesh(leaves, crops);
  const fields = [bed, bed.clone(), bed.clone()];
  fields.forEach((field, i) => {
    field.name = "crops";
    field.position.set(3.8 + i * 1.08, 0.088, 2.11 - i * 0.32);
    field.rotation.y = 0.28;
    group.add(field);
  });
  const tint = new Color();
  let height = 0.05;
  function season(month: number, snap: boolean) {
    height = [0.05, 0.05, 0.12, 0.24, 0.43, 0.63, 0.82, 0.97, 1, 0.78, 0.25, 0.05][month] ?? 0.05;
    tint.setHex(
      month < 2 || month === 11
        ? 0xd5a75c
        : month < 5
          ? 0x9ecf4b
          : month < 7
            ? 0x75af35
            : month === 7
              ? 0xc7c03b
              : 0xffc329,
    );
    if (snap) {
      leaves.color.copy(tint);
      for (const field of fields) field.scale.y = height;
    }
  }
  season(0, true);
  const blades = mesh(material, sails);
  blades.name = "mill-sails";
  const pivot = new Group();
  pivot.position.set(5.14, 1.51, -0.47);
  pivot.rotation.y = -0.35;
  blades.position.z = 0.64;
  pivot.add(blades);
  const boats = [mesh(material, sailboat), mesh(material, sailboat)] as const;
  boats[0].position.set(3.19, -0.95, 7.31);
  boats[0].rotation.y = -0.55;
  boats[0].scale.setScalar(1.09);
  boats[1].position.set(-7.96, -0.95, 3.89);
  boats[1].rotation.y = 0.54;
  boats[1].scale.setScalar(0.86);
  group.add(people.group, pivot, ...boats);
  let seconds = 0,
    count = 0;
  const sites = new Map<number, ReturnType<typeof construction>>();
  let previous: Plot[] = [];
  let staffed: Landscape["village"]["staffed"] = [];
  let lots: (Lot | undefined)[] = [];
  let previousLevel = 0;
  function refresh(seed: number, v: Landscape["village"], grow: boolean) {
    staffed = v.staffed;
    const plots = homes(seed, v);
    const next = villageLots(plots, v.buildings);
    if (!grow) {
      for (const build of sites.values()) build.dispose();
      sites.clear();
    } else {
      // Each lot owns its progress. A reversal retraces the same build instead
      // of dropping the entire mesh or hiding a neighbour for a frame.
      for (let i = 0; i < Math.max(lots.length, next.length); i++) {
        const old = sites.get(i);
        const before = lots[i],
          after = next[i];
        if (!after && old && !old.oldFloors) continue;
        if (
          after &&
          old &&
          old.plot.landmark === after.landmark &&
          (after.landmark || old.level === v.technology) &&
          old.plot.floors === after.floors
        )
          continue;
        const plot = after ?? before;
        if (!plot) continue;
        if (
          !old &&
          before &&
          after &&
          before.landmark === after.landmark &&
          before.floors === after.floors
        )
          continue;
        old?.dispose();
        const converting = after?.landmark && before && after.landmark !== before.landmark;
        const replacing = converting && !old ? { plot: before, level: previousLevel } : undefined;
        const upgrading = !converting && before && after && before.floors !== after.floors && !old;
        const delay = after?.landmark ? 0 : Math.min(5, Math.max(0, i - count)) * 0.18;
        const progress = converting
          ? replacing
            ? -teardown
            : 0
          : after
            ? (old?.progress ?? (upgrading ? 0 : -delay))
            : finish;
        if (!after && progress <= 0) {
          sites.delete(i);
          continue;
        }
        const build = construction(
          material,
          plot,
          after ? v.technology : previousLevel,
          progress,
          upgrading ? before.floors : after && !converting ? old?.oldFloors : 0,
          replacing,
        );
        sites.set(i, build);
        group.add(build.site);
        if (build.former) group.add(build.former);
      }
    }
    count = v.homes;
    fields.forEach((field, i) => {
      field.visible = count > 0 && (i < 2 || v.age !== "settlement");
    });
    previous = plots;
    lots = next;
    previousLevel = v.technology;
    pivot.visible = count > 0 && v.age !== "settlement";
  }
  const initialRoutine: Routine = { phase: "낮", weather: "clear" };
  let currentRoutine = initialRoutine;
  function updateCrew(conditions: Routine) {
    crew.update(lots, sites, seconds, conditions, staffed);
  }
  function animate(delta: number, conditions = currentRoutine) {
    currentRoutine = conditions;
    seconds += delta;
    const blend = 1 - Math.exp(-delta * 6);
    leaves.color.lerp(tint, blend);
    for (const field of fields) field.scale.y += (height - field.scale.y) * blend;
    people.animate(delta, previous, conditions);
    blades.rotation.z = -seconds * 0.93;
    boats.forEach((boat, i) => {
      const wave = seconds * 1.71 + i * 2;
      boat.position.y = -0.95 + 0.043 * Math.sin(wave);
      boat.rotation.z = 0.046 * Math.sin(wave + 0.8);
      boat.rotation.x = 0.068 * Math.cos(wave * 0.78);
    });
    let completed = false;
    for (const [i, build] of sites) {
      if (build.animate(delta, !lots[i])) {
        build.dispose();
        sites.delete(i);
        completed = true;
      }
    }
    updateCrew(conditions);
    return completed;
  }
  return {
    group,
    poses: people.poses,
    workplaces: crew.positions,
    updateCrew,
    season,
    refresh,
    animate,
    sites,
    get building() {
      return sites.size > 0;
    },
    reset() {
      seconds = 0;
      currentRoutine = initialRoutine;
      people.reset();
    },
    dispose() {
      people.dispose();
      crew.dispose();
      bed.geometry.dispose();
      leaves.dispose();
      blades.geometry.dispose();
      for (const boat of boats) boat.geometry.dispose();
      for (const build of sites.values()) build.dispose();
      sites.clear();
    },
  };
}
