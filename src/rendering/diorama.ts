import {
  BasicShadowMap,
  BufferGeometry,
  Raycaster,
  Vector2,
  DirectionalLight,
  DoubleSide,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  OrthographicCamera,
  RingGeometry,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import { launchChoice, type ChoiceFlight } from "./choice-flight";
import { atmosphere } from "./atmosphere";
import { daylight } from "./daylight";
import type { Point } from "./geometry";
import type { Landmark } from "./landmarks";
import { precipitation, seasonOf, taskFor, type Landscape, type LightMode } from "./landscape";
import { adaptiveResolution } from "./resolution";
import type { Routine } from "./residents";
import { seasonalLayer } from "./seasons";
import { villageLife } from "./life";
import { nature } from "./nature";
import { meadow, terrain } from "./terrain";
import { settlement, woodland, type Building } from "./village";
import { workplaceViews } from "./workers";

// Static layers stay batched while separate props move on a presentation clock.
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
  const lighting = daylight(light, sky);
  const effects = atmosphere();
  scene.add(effects.group);
  scene.add(lighting.lanterns, lighting.pools);
  let season: ReturnType<typeof seasonOf> = seasonOf(0);
  let remaining = 0;
  const colors = new Map<string, ReturnType<typeof seasonalLayer>>();
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  material.shadowSide = DoubleSide;
  const outdoors = nature(material);
  scene.add(outdoors.group);
  const life = villageLife(material);
  scene.add(life.group);
  const layers = new Map<string, Mesh<BufferGeometry, MeshLambertMaterial>>();
  function set(name: string, build: () => BufferGeometry) {
    const geometry = build();
    colors.set(name, seasonalLayer(geometry, season));
    const old = layers.get(name);
    if (old) {
      old.geometry.dispose();
      old.geometry = geometry;
      return;
    }
    const mesh = new Mesh(geometry, name === "trees" ? outdoors.trees : material);
    mesh.name = name;
    mesh.castShadow = name !== "meadow";
    mesh.receiveShadow = true;
    layers.set(name, mesh);
    scene.add(mesh);
  }
  const buildings: Building[] = [];
  const highlight = new Mesh(
    new BufferGeometry(),
    new MeshBasicMaterial({
      color: 0xffd565,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  highlight.visible = false;
  highlight.name = "building-highlight";
  function pick(ray: Raycaster) {
    const village = layers.get("village");
    if (!village) return null;
    const hit = ray.intersectObject(village, false)[0];
    const face = hit?.faceIndex;
    let result =
      face == null ? null : (buildings.find((b) => b.start <= face && face < b.end) ?? null);
    let distance = hit?.distance ?? Infinity;
    for (const [lot, build] of life.sites) {
      if (!build.site.visible) continue;
      const piece = ray.intersectObjects(
        build.site.children.filter((o) => o.visible),
        false,
      )[0];
      if (piece && piece.distance < distance) {
        result = buildings.find((b) => b.lot === lot) ?? null;
        distance = piece.distance;
      }
    }
    const trees = layers.get("trees");
    if (result && trees && (ray.intersectObject(trees, false)[0]?.distance ?? Infinity) < distance)
      return null;
    return result;
  }
  let previous: Landscape | undefined;
  function rebuildVillage(plan: Landscape) {
    const lights: Point[] = [];
    const chimneys: Point[] = [];
    buildings.length = 0;
    set("village", () => {
      const geometry = settlement(plan.seed, plan.village, life.sites, lights, chimneys, buildings);
      highlight.geometry.dispose();
      highlight.geometry = new BufferGeometry().setAttribute(
        "position",
        geometry.getAttribute("position"),
      );
      return geometry;
    });
    if (!highlight.parent) layers.get("village")?.add(highlight);
    effects.place(chimneys, plan.village.homes > 0);
    lighting.place(lights);
  }
  function sync(plan: Landscape, grow = false) {
    const { seed, canopy, village, weather } = plan;
    const reset = previous?.seed !== seed;
    if (reset) set("terrain", () => terrain(seed));
    if (reset || previous?.canopy !== canopy) {
      set("meadow", () => meadow(seed, canopy));
      set("trees", () => woodland(seed, canopy));
    }
    const changed = reset || JSON.stringify(previous?.village) !== JSON.stringify(village);
    if (reset || !grow) life.reset();
    if (changed || (!grow && life.building)) {
      life.refresh(seed, village, grow && !reset);
      rebuildVillage(plan);
    }
    if (reset || !grow || changed) life.animate(0);
    if (reset || !grow) lighting.update("자동", weather === "rain", 0, true, false);
    previous = plan;
    return changed || reset || !grow;
  }
  function dispose() {
    highlight.material.dispose();
    highlight.geometry.dispose();
    lighting.dispose();
    effects.dispose();
    outdoors.dispose();
    colors.clear();
    life.dispose();
    for (const mesh of layers.values()) mesh.geometry.dispose();
    layers.clear();
    material.dispose();
    light.shadow.dispose();
    scene.clear();
  }
  function animate(delta: number, conditions?: Routine) {
    if (!life.animate(delta, conditions) || !previous) return false;
    rebuildVillage(previous);
    return true;
  }
  return {
    scene,
    buildings,
    pick,
    emphasize(building: Building | null) {
      highlight.visible = !!building && building.end > building.start;
      if (building)
        highlight.geometry.setDrawRange(building.start * 3, (building.end - building.start) * 3);
    },
    poses: life.poses,
    workplaces: life.workplaces,
    updateCrew: life.updateCrew,
    lighting,
    effects,
    outdoors,
    season(month: number, snap: boolean) {
      life.season(month, snap);
      const next = seasonOf(month);
      if (next === season && !snap) return;
      season = next;
      remaining = snap ? 0 : 0.48;
      for (const layer of colors.values()) {
        layer.change(next);
        if (snap) layer.apply(1);
      }
    },
    blendSeason(delta: number) {
      if (remaining <= 0) return false;
      for (const layer of colors.values()) layer.apply(Math.min(1, delta / remaining));
      remaining = Math.max(0, remaining - delta);
      return remaining > 0;
    },
    sync,
    animate,
    get building() {
      return life.building;
    },
    dispose,
  };
}

export interface View {
  plan: Landscape;
  zoom: number;
  angle: number;
  dragging: boolean;
  live: boolean;
  motion: "normal" | "reduced" | "enabled";
  blocked: boolean;
  generation: number;
  tick: number;
  month: number;
  lightMode: LightMode;
  onPhase: (phase: Exclude<LightMode, "자동">) => void;
  inspection?: Building | null;
  focus: number | Landmark | null;
  label: { readonly current: HTMLDivElement | null };
  onTask: (task: string) => void;
  flight?: ChoiceFlight;
  onReady?: (generation: number, finished: readonly Landmark[]) => void;
}

export function mountIsland(canvas: HTMLCanvasElement, first: View) {
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
  });
  if (!context) return null;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = BasicShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const model = createIslandScene();
  const chart = canvas.closest<HTMLElement>(".chart");
  const marker = new Mesh(
    new RingGeometry(0.24, 0.272, 36),
    new MeshBasicMaterial({ color: 0xffd044, depthWrite: false }),
  );
  marker.rotation.x = -Math.PI / 2;
  model.scene.add(marker);
  const ray = new Raycaster();
  let hover: Building | null = null;
  const anchor = new Vector3();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  let target = first,
    angle = first.angle,
    zoom = first.zoom,
    frame = 0;
  let width = 0,
    height = 0;
  let lastPlan: Landscape | undefined;
  let launched: ChoiceFlight | undefined;
  let overview = false;
  let flight: ReturnType<typeof launchChoice> | undefined;
  let generation = -1,
    month = 0,
    tick = 0,
    burst = 0;
  let reduced = first.motion === "reduced";
  let lastFrame = 0;
  let phase: LightMode = "낮";
  let centerX = 0,
    centerZ = 0.3,
    centerY = 0.08,
    task = "";
  const resolution = adaptiveResolution();
  let elevation = 13.15;
  function draw(time: number) {
    frame = 0;
    if (!width || !height || document.hidden) return;
    const reset = generation !== target.generation || target.tick < tick;
    const freeze = !reduced && target.motion === "reduced";
    reduced = target.motion === "reduced";
    if (reset || target.live || target.blocked) burst = 0;
    else if (target.month !== month) burst = 1.25;
    else if (target.tick > tick) burst = 1.25;
    if (reset || freeze || target.month !== month) model.season(target.month, reset || reduced);
    month = target.month;
    generation = target.generation;
    tick = target.tick;
    let rebuilt = false;
    if (reset || (freeze && model.building) || target.plan !== lastPlan) {
      const canopyChanged = lastPlan?.canopy !== target.plan.canopy;
      rebuilt = model.sync(target.plan, !reset && !reduced);
      if (rebuilt || canopyChanged) renderer.shadowMap.needsUpdate = true;
      lastPlan = target.plan;
    }
    const snap = target.dragging || target.motion !== "normal";
    const elapsed = lastFrame ? Math.max(0, time - lastFrame) : 16;
    const delta = Math.min(elapsed, 40) / 1000;
    const moving = !reduced && !target.blocked && (target.live || burst > 0 || model.building);
    if (reset || freeze) model.lighting.reset();
    const sky = model.lighting.update(
      target.lightMode,
      target.plan.weather === "rain",
      Math.min(elapsed, 150) / 1000,
      reset || reduced || target.blocked,
      moving && target.live,
    );
    if (phase !== sky.phase) {
      phase = sky.phase;
      target.onPhase(phase);
    }
    const ocean = sky.glow.toFixed(2);
    if (chart?.style.getPropertyValue("--night") !== ocean)
      chart?.style.setProperty("--night", ocean);
    const changing = model.blendSeason(target.blocked ? 1 : Math.min(elapsed, 150) / 1000);
    const weather = precipitation(target.plan.weather, month);
    const fading = model.effects.update(weather, delta, reset || reduced, moving);
    model.outdoors.update(moving ? delta : 0, reset, weather !== "clear", sky.glow);
    if (canvas.dataset.weather !== weather) canvas.dataset.weather = weather;
    if (resolution.sample(elapsed, moving)) sizeBuffer();
    if (moving) {
      burst = Math.max(0, burst - delta);
      if (model.animate(delta, { phase: sky.routinePhase, weather })) {
        rebuilt = true;
        renderer.shadowMap.needsUpdate = true;
      }
    } else model.updateCrew({ phase: sky.routinePhase, weather });
    const blend = 1 - Math.exp(-delta / 0.075);
    const move = (value: number, to: number) =>
      snap || Math.abs(to - value) < 0.002 ? to : value + (to - value) * blend;
    const cancelFlight = reset || reduced || target.blocked;
    const launching = target.flight && target.flight !== launched;
    // Keep outer lots on screen until construction ends, without changing player controls.
    if (launching) overview = true;
    if (cancelFlight || (!model.building && !flight && !launching) || target.dragging)
      overview = false;
    const inspected = target.inspection;
    const viewpoint = inspected
      ? undefined
      : typeof target.focus === "string"
        ? workplaceViews[target.focus]
        : undefined;
    const heading = target.angle + (viewpoint?.[0] ?? 0);
    const altitude = viewpoint?.[1] ?? 13.15;
    angle = move(angle, heading);
    elevation = move(elevation, altitude);
    const resident = typeof target.focus === "number" ? model.poses[target.focus] : undefined;
    const worker =
      typeof target.focus === "string" ? model.workplaces.get(target.focus) : undefined;
    const person = inspected ? undefined : (worker ?? resident);
    const text =
      person?.task ||
      (resident && typeof target.focus === "number"
        ? taskFor(target.focus, month, resident.work > 0.08, resident.returning)
        : "");
    if (text !== task) {
      task = text;
      target.onTask(task);
    }
    const follow = (from: number, to: number) =>
      reduced || Math.abs(to - from) < 0.001
        ? to
        : from + (to - from) * (1 - Math.exp(-delta / 0.18));
    // Keep the wider village in view. Track more closely when zoomed in or on a phone.
    const aspect = width / height;
    let goal = inspected
      ? aspect < 1
        ? 3.15
        : 2.35
      : worker
        ? (aspect < 1 ? 3.9 : 3.1) + (target.zoom - 1)
        : target.zoom * (person && aspect < 1 ? 1.34 : 1);
    if (overview) goal = Math.min(target.zoom, aspect < 1 ? 0.78 : 1);
    zoom = move(zoom, goal);
    const yaw = (angle * Math.PI) / 180;
    const half =
      Math.max(4.28 + Math.sin(yaw) ** 2 * 1.65, (aspect < 1 ? 5.9 : 8.45) / aspect) / zoom;
    const range = Math.min(half, half * aspect);
    const offset = (n: number, limit: number) => n - Math.min(limit, Math.max(-limit, n)) * 0.94;
    let x = inspected
      ? inspected.x
      : worker
        ? worker.x - Math.sin(yaw) * 0.27
        : person
          ? offset(person.x, range * (aspect < 1 ? 0.44 : 0.9))
          : 0;
    let z = inspected
      ? inspected.z
      : worker
        ? worker.z - Math.cos(yaw) * 0.27
        : person
          ? 0.3 + offset(person.z - 0.3, range * 0.55)
          : 0.3;
    let y = inspected ? (aspect < 1 ? -0.32 : 0.55) : person ? person.y + 0.12 : 0.08;
    if (overview) {
      x = 0;
      z = 0.3;
      y = aspect < 1 ? -0.9 : 0.08;
    }
    centerX = follow(centerX, x);
    centerZ = follow(centerZ, z);
    centerY = follow(centerY, y);
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.top = half;
    model.effects.scale.value = canvas.height / (2 * half);
    camera.bottom = -half;
    camera.position.set(
      centerX + Math.sin(yaw) * 20,
      centerY + elevation,
      centerZ + Math.cos(yaw) * 20,
    );
    camera.lookAt(centerX, centerY, centerZ);
    // Bias the glow toward the camera so the window sill doesn't cut the halo in half.
    model.lighting.lanterns.position
      .set(Math.sin(yaw), elevation / 20, Math.cos(yaw))
      .multiplyScalar(0.17);
    camera.updateProjectionMatrix();
    const picked =
      inspected ?? (!target.blocked && hover && model.buildings.includes(hover) ? hover : null);
    model.emphasize(picked);
    marker.visible = !!person || !!picked;
    marker.scale.setScalar(picked ? 3.2 : 1);
    if (picked) marker.position.set(picked.x, 0.08, picked.z);
    const label = target.label.current;
    if (person && label) {
      if (!picked) marker.position.set(person.x, person.y + 0.09, person.z);
      camera.updateMatrixWorld();
      anchor.set(person.x, person.y + 0.55, person.z).project(camera);
      const left = ((anchor.x + 1) * width) / 2;
      const top = ((1 - anchor.y) * height) / 2;
      label.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      const side = !worker && left > Math.max(width * 0.5, width - 276) ? "left" : "right";
      if (label.dataset.side !== side) label.dataset.side = side;
    }
    renderer.render(model.scene, camera);
    if (cancelFlight || launching) {
      flight?.dispose();
      flight =
        !cancelFlight && target.flight
          ? launchChoice(canvas, target.flight, model.buildings)
          : undefined;
    }
    launched = target.flight;
    if (flight && !flight.draw(delta, camera, width, height)) {
      flight = undefined;
      if (overview) request();
    }
    if (rebuilt && target.plan.village.buildings.length) {
      // Lots still under construction have no triangles in the static village mesh.
      target.onReady?.(
        generation,
        model.buildings.flatMap((b) => (b.landmark && b.end > b.start ? [b.landmark] : [])),
      );
    }
    if (canvas.dataset.view !== "3d") canvas.dataset.view = "3d";
    const activity = moving ? (model.building ? "building" : "walking") : "still";
    if (canvas.dataset.activity !== activity) canvas.dataset.activity = activity;
    if (
      flight ||
      fading ||
      changing ||
      sky.changing ||
      moving ||
      angle !== heading ||
      elevation !== altitude ||
      zoom !== goal ||
      centerX !== x ||
      centerZ !== z ||
      centerY !== y
    ) {
      lastFrame = time;
      request();
    } else lastFrame = 0;
  }
  function request() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function visibility() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = 0;
    request();
  }
  document.addEventListener("visibilitychange", visibility);
  function resize() {
    if (width === canvas.clientWidth && height === canvas.clientHeight) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    sizeBuffer();
    request();
  }
  function sizeBuffer() {
    const scale = resolution.scale(width, height, window.devicePixelRatio);
    const w = Math.round(width * scale);
    const h = Math.round(height * scale);
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {
    buildings: model.buildings,
    task(id: Landmark) {
      return model.workplaces.get(id)?.task;
    },
    pick(clientX: number, clientY: number) {
      const rect = canvas.getBoundingClientRect();
      ray.setFromCamera(
        new Vector2(
          ((clientX - rect.left) / rect.width) * 2 - 1,
          1 - ((clientY - rect.top) / rect.height) * 2,
        ),
        camera,
      );
      return model.pick(ray);
    },
    hover(building: Building | null) {
      if (hover === building) return;
      hover = building;
      request();
    },
    update(view: View) {
      if (view.zoom !== target.zoom || view.focus !== target.focus || view.angle !== target.angle)
        overview = false;
      target = view;
      request();
    },
    dispose() {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", visibility);
      observer.disconnect();
      flight?.dispose();
      marker.geometry.dispose();
      chart?.style.removeProperty("--night");
      marker.material.dispose();
      model.dispose();
      renderer.dispose();
      if (!context.isContextLost()) renderer.forceContextLoss();
    },
  };
}
