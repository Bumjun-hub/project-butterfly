import { Group, type Material, Mesh } from "three";
import { Facets } from "./geometry";
import type { Landscape } from "./landscape";
import { arm, head, residents } from "./residents";
import { sailboat } from "./terrain";
import { type BuildingPart, homes, house, sails } from "./village";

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

function construction(material: Material, plot: Plot, level: number, start: number) {
  const { x, z, yaw, size, color, floors } = plot;
  const site = new Group();
  site.name = "construction";
  site.position.set(x, 0, z);
  site.rotation.y = yaw;
  site.scale.setScalar(size);
  function part(name: BuildingPart) {
    const piece = mesh(material, (m) => house(m, color, floors, level, name));
    piece.name = name;
    site.add(piece);
    return piece;
  }
  part("base");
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
  function animate(time: number) {
    const t = Math.max(0, time - start);
    const rise = phase(t, 0.08, 0.7),
      fill = phase(t, 0.72, 1.46),
      cap = phase(t, 1.5, 1.97);
    frame.scale.y = 0.06 + rise * 0.94;
    walls.visible = fill > 0;
    walls.scale.y = Math.max(0.01, fill);
    roof.visible = cap > 0;
    roof.scale.setScalar(0.002 + 0.998 * cap);
    roof.position.y = (1 - cap) * (0.67 * floors + 0.4);
    props.visible = t < 1.86;
    const swing = Math.sin(11 * t);
    worker.rotation.x = 0.08 + 0.15 * swing;
    mallet.rotation.x = -1.22 + 0.89 * swing;
    worker.visible = t < 2.06;
    const puff = phase(t, 1.87, 2.37);
    dust.visible = puff > 0 && puff < 1;
    dust.scale.set(1 + puff * 0.35, Math.max(0.001, Math.sin(puff * Math.PI)), 1 + puff * 0.35);
    dust.position.y = puff * 0.27;
    return t >= 2.37;
  }
  return {
    site,
    animate,
    start,
    dispose() {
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
  function refresh(seed: number, v: Landscape["village"], grow: boolean) {
    const plots = homes(seed, v);
    const first = grow ? count : v.homes;
    for (const [index, old] of sites) {
      old.dispose();
      if (!grow || index >= v.homes) sites.delete(index);
    }
    // Completion stays in plot order so the static prefix never covers an active site.
    let latest = seconds;
    for (const [index, plot] of plots.entries()) {
      const old = sites.get(index);
      if (!old && index < first) continue;
      const start = old?.start ?? Math.max(latest, seconds + Math.min(index - first, 4) * 0.12);
      latest = Math.max(latest, start);
      const build = construction(material, plot, v.technology, start);
      sites.set(index, build);
      group.add(build.site);
    }
    count = v.homes;
    pivot.visible = count > 0 && v.age !== "settlement";
  }
  function animate(delta: number) {
    seconds += delta;
    people.animate(seconds, count);
    blades.rotation.z = -seconds * 0.93;
    boats.forEach((boat, i) => {
      const wave = seconds * 1.71 + i * 2;
      boat.position.y = -0.95 + 0.043 * Math.sin(wave);
      boat.rotation.z = 0.046 * Math.sin(wave + 0.8);
      boat.rotation.x = 0.068 * Math.cos(wave * 0.78);
    });
    let completed = false;
    for (const [i, build] of sites) {
      if (build.animate(seconds)) {
        build.dispose();
        sites.delete(i);
        completed = true;
      }
    }
    return completed;
  }
  return {
    group,
    refresh,
    animate,
    get built() {
      return count - sites.size;
    },
    get building() {
      return sites.size > 0;
    },
    reset() {
      seconds = 0;
    },
    dispose() {
      people.dispose();
      blades.geometry.dispose();
      for (const boat of boats) boat.geometry.dispose();
      for (const build of sites.values()) build.dispose();
      sites.clear();
    },
  };
}
