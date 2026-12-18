import {
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  type MeshLambertMaterial,
  Object3D,
} from "three";
import { element, Facets } from "./geometry";
import { bends } from "./terrain";

function gull() {
  const m = new Facets();
  const white = 0xfff6df,
    grey = 0xb9d1da,
    ink = 0x304655;
  m.box(0, -0.028, 0, 0.068, 0.062, 0.19, white);
  m.box(0, 0.008, 0.082, 0.065, 0.057, 0.063, white);
  m.tri(0xffb546, [-0.024, 0.03, 0.11], [0.024, 0.03, 0.11], [0, 0.024, 0.179]);
  m.tri(grey, [0, 0, 0], [-0.072, 0.022, -0.177], [0.072, 0.022, -0.177]);
  for (const side of [-1, 1]) {
    const elbow = 0.182 * side;
    m.quad(
      white,
      [0, 0.02, 0.048],
      [elbow, 0.073, 0.074],
      [elbow, 0.073, -0.045],
      [0, 0.02, -0.073],
    );
    m.quad(
      grey,
      [elbow, 0.073, 0.074],
      [side * 0.3, 0.054, 0.009],
      [side * 0.3, 0.054, -0.074],
      [elbow, 0.073, -0.045],
    );
    m.tri(
      ink,
      [side * 0.3, 0.054, 0.009],
      [side * 0.4, 0.016, -0.115],
      [side * 0.3, 0.054, -0.074],
    );
  }
  return m.finish();
}

export function nature(base: MeshLambertMaterial) {
  const group = new Group();
  const time = { value: 0 };
  const wind = { value: 1 };
  const trees = base.clone();
  trees.onBeforeCompile = (shader) => {
    shader.uniforms.breezeTime = time;
    shader.uniforms.gust = wind;
    shader.vertexShader =
      `uniform float breezeTime, gust;
    ` +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      float h = max(0., position.y-0.22);
      float wave = sin(breezeTime*1.85+position.x*0.94-position.z*0.51);
      float bend = (wave + 0.34*sin(breezeTime*3.43+position.z))*h*h*0.035*gust;
      transformed.xz += vec2(-bend, bend*0.38);
    `,
      );
  };

  const plumage = new MeshBasicMaterial({
    vertexColors: true,
    side: DoubleSide,
    transparent: true,
  });
  plumage.onBeforeCompile = (shader) => {
    shader.uniforms.flightTime = time;
    shader.vertexShader =
      `uniform float flightTime;
    ` +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      float phase = float(gl_InstanceID)*1.76;
      float beat = sin(flightTime*13.0+phase)*smoothstep(-0.45,0.38,sin(flightTime*1.75+phase));
      float span = max(0.,abs(position.x)-0.075);
      float angle = beat*0.78;
      transformed.x += sign(position.x)*span*(cos(angle)-1.);
      transformed.y += span*sin(angle);
    `,
      );
  };
  const birds = new InstancedMesh(gull(), plumage, 3);
  birds.name = "gulls";

  // Share one small diamond between stream highlights, waterfall and surf.
  const foam = new Facets();
  foam.quad(0xffffff, [-0.5, 0, 0], [0, 0, 0.5], [0.5, 0, 0], [0, 0, -0.5]);
  const spray = new MeshBasicMaterial({
    color: 0xc8fffa,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
  });
  const streamCount = (bends.length - 1) * 4;
  const water = new InstancedMesh(foam.finish(), spray, streamCount + 14 + 36);
  water.name = "ripples";
  for (const mesh of [birds, water]) {
    mesh.material.forceSinglePass = true;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    group.add(mesh);
  }
  const node = new Object3D();
  node.rotation.order = "YXZ";
  function stamp(mesh: InstancedMesh, i: number) {
    node.updateMatrix();
    mesh.setMatrixAt(i, node.matrix);
  }
  function flow(t: number) {
    for (let i = 0; i < streamCount; i++) {
      const j = Math.floor(i / 4);
      const [x, z] = element(bends, j),
        [u, v] = element(bends, j + 1);
      const dx = u - x,
        dz = v - z,
        length = Math.hypot(dx, dz);
      const f = ((t * (0.74 + 0.08 * (i % 3))) / length + i * 0.618) % 1;
      const lane = 0.215 * Math.sin(i * 7.19);
      node.position.set(
        x + dx * f + (lane * dz) / length,
        0.055,
        z + dz * f - (lane * dx) / length,
      );
      node.rotation.set(0, Math.atan2(dx, dz), 0);
      node.scale.set(0.044, 1, (0.14 + 0.11 * (i % 2)) * Math.sin(f * Math.PI));
      stamp(water, i);
    }
    for (let i = 0; i < 14; i++) {
      const f = (t * 1.82 + i * 0.382) % 1;
      node.position.set(-2.075 + i * 0.055, 0.04 - f * 0.94, 6.206);
      node.rotation.set(Math.PI / 2, 0, 0);
      node.scale.set(0.043, 1, 0.31 * Math.sin(f * Math.PI));
      stamp(water, streamCount + i);
    }
    for (let i = 0; i < 36; i++) {
      const f = (t * 0.39 + i * 0.618) % 1,
        a = i * 2.4;
      const r = 1.35 - f * 0.21;
      node.position.set(7.9 * r * Math.cos(a), -0.926, 5.6 * r * Math.sin(a));
      node.rotation.set(0, Math.atan2(-5.6 * Math.cos(a), -7.9 * Math.sin(a)), 0);
      node.scale.set(0.64 * Math.sin(Math.PI * f), 1, 0.065);
      stamp(water, streamCount + 14 + i);
    }
    water.instanceMatrix.needsUpdate = true;
  }
  function update(delta: number, reset: boolean, wet: boolean, darkness: number) {
    if (reset) time.value = 0;
    time.value += delta;
    const t = time.value;
    wind.value += ((wet ? 1.55 : 1) - wind.value) * (reset ? 1 : 1 - Math.exp(-delta * 2));
    spray.opacity = 0.82 - 0.51 * darkness;
    plumage.opacity = Math.max(0, 1 - darkness * 1.3);
    birds.visible = plumage.opacity > 0.01;
    if (!reset && !delta) return;
    flow(t);
    for (let i = 0; i < birds.count; i++) {
      const a = 2.82 - t * 0.29 + i * 0.165;
      const radius = 7.05 + (i === 1 ? 0.62 : i === 2 ? -0.72 : 0);
      const climb = Math.max(0, -Math.sin(a));
      node.position.set(
        radius * Math.cos(a),
        2.78 + 0.17 * Math.sin(t * 1.1 + i) + 1.95 * climb * climb,
        4.68 * Math.sin(a),
      );
      node.rotation.set(
        0,
        Math.atan2(radius * Math.sin(a), -4.68 * Math.cos(a)),
        0.24 + 0.14 * Math.cos(t * 1.3 + i),
      );
      node.scale.setScalar(i === 0 ? 1.14 : 0.97);
      stamp(birds, i);
    }
    birds.instanceMatrix.needsUpdate = true;
  }
  update(0, true, false, 0);
  return {
    group,
    trees,
    update,
    dispose() {
      for (const mesh of [birds, water]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
        mesh.dispose();
      }
      trees.dispose();
      group.clear();
    },
  };
}
