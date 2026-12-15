import {
  type BufferGeometry,
  DirectionalLight,
  DoubleSide,
  HemisphereLight,
  Mesh,
  MeshLambertMaterial,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
} from "three";
import type { Landscape } from "./landscape";
import { meadow, terrain } from "./terrain";
import { settlement, woodland } from "./village";

// Each layer is a single draw call. No simulation timers or per-frame world mutation.
export function createIslandScene() {
  const scene = new Scene();
  const light = new DirectionalLight(0xffe2b1, 2.46);
  light.position.set(-9, 14, 7);
  light.castShadow = true;
  Object.assign(light.shadow.camera, {
    left: -11,
    right: 11,
    top: 11,
    bottom: -11,
    near: 1,
    far: 38,
  });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.bias = -0.00045;
  light.shadow.normalBias = 0.024;
  const sky = new HemisphereLight(0xe0efff, 0x927557, 1.82);
  scene.add(sky, light);
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  material.shadowSide = DoubleSide;
  const layers = new Map<string, Mesh<BufferGeometry, MeshLambertMaterial>>();
  function set(name: string, build: () => BufferGeometry) {
    const geometry = build();
    const old = layers.get(name);
    if (old) {
      old.geometry.dispose();
      old.geometry = geometry;
      return;
    }
    const mesh = new Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = name !== "meadow";
    mesh.receiveShadow = true;
    layers.set(name, mesh);
    scene.add(mesh);
  }
  let previous: Landscape | undefined;
  function sync(plan: Landscape) {
    const { seed, canopy, village, weather } = plan;
    const reset = previous?.seed !== seed;
    if (reset) set("terrain", () => terrain(seed));
    if (reset || previous?.canopy !== canopy) {
      set("meadow", () => meadow(seed, canopy));
      set("trees", () => woodland(seed, canopy));
    }
    if (reset || JSON.stringify(previous?.village) !== JSON.stringify(village))
      set("village", () => settlement(seed, village));
    const rainy = weather === "rain";
    light.color.setHex(rainy ? 0xc5defb : 0xffe2b1);
    light.intensity = rainy ? 1.6 : 2.46;
    sky.color.setHex(rainy ? 0xc6deff : 0xe0efff);
    previous = plan;
  }
  function dispose() {
    for (const mesh of layers.values()) mesh.geometry.dispose();
    layers.clear();
    material.dispose();
    light.shadow.dispose();
    scene.clear();
  }
  return { scene, sync, dispose };
}

export interface View {
  plan: Landscape;
  zoom: number;
  angle: number;
  dragging: boolean;
}

export function mountIsland(canvas: HTMLCanvasElement, first: View) {
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!context) return null;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  const model = createIslandScene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let target = first,
    angle = first.angle,
    zoom = first.zoom,
    frame = 0;
  let width = 0,
    height = 0;
  let lastPlan = "";
  let lastFrame = 0;
  function draw(time: number) {
    frame = 0;
    if (!width || !height) return;
    const next = JSON.stringify(target.plan);
    if (next !== lastPlan) {
      model.sync(target.plan);
      renderer.shadowMap.needsUpdate = true;
      lastPlan = next;
    }
    const snap = target.dragging || motion.matches;
    const elapsed = lastFrame ? time - lastFrame : 16;
    const blend = 1 - Math.exp(-elapsed / 38);
    const move = (value: number, to: number) =>
      snap || Math.abs(to - value) < 0.002 ? to : value + (to - value) * blend;
    angle = move(angle, target.angle);
    zoom = move(zoom, target.zoom);
    const aspect = width / height;
    const yaw = (angle * Math.PI) / 180;
    const half = Math.max(6.31 + Math.sin(yaw) ** 2 * 1.04, 11.5 / aspect) / zoom;
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.top = half;
    camera.bottom = -half;
    camera.position.set(Math.sin(yaw) * 20, 14.6, Math.cos(yaw) * 20);
    camera.lookAt(0, 0.08, 0);
    camera.updateProjectionMatrix();
    renderer.render(model.scene, camera);
    canvas.dataset.view = "3d";
    if (angle !== target.angle || zoom !== target.zoom) {
      lastFrame = time;
      request();
    } else lastFrame = 0;
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    if (width === canvas.clientWidth && height === canvas.clientHeight) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(1.75, window.devicePixelRatio, Math.sqrt(2200000 / (width * height)));
    renderer.setSize(Math.round(width * scale), Math.round(height * scale), false);
    request();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {
    update(view: View) {
      target = view;
      if (view.angle !== angle || view.zoom !== zoom || JSON.stringify(view.plan) !== lastPlan)
        request();
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      model.dispose();
      renderer.dispose();
      if (!context.isContextLost()) renderer.forceContextLoss();
    },
  };
}
