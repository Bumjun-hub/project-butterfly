import {
  AdditiveBlending,
  BufferGeometry,
  CircleGeometry,
  ConeGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Points,
  ShaderMaterial,
} from "three";
import { Facets, type Point, tau } from "./geometry";
import { sampler, type precipitation } from "./landscape";
import { hearth } from "./village";

type Weather = ReturnType<typeof precipitation>;

// Each point keeps its initial position and phase. Only the shared clock changes per frame.
function shower(snow: boolean, time: { value: number }, scale: { value: number }) {
  const random = sampler(0xd11f);
  const positions: number[] = [];
  for (let i = 0; i < (snow ? 820 : 1350); i++) {
    positions.push(random() * 22 - 11, random(), random() * 21 - 8);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  const opacity = { value: 0 };
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time, scale, opacity },
    defines: snow ? { SNOW: 1 } : {},
    vertexShader: `
      uniform float time, scale;
      varying float fade;
      void main(){
        float seed = fract(position.x*3.8 + position.z*0.73);
        #ifdef SNOW
          float t = fract(position.y + time*(0.095+seed*0.075));
          float wind = 0.42*sin(time*1.6+position.z) - 1.2*t;
          gl_PointSize = max(2.3+seed*0.75, scale*(0.032+seed*0.046));
        #else
          float t = fract(position.y + time*(1.1+seed*0.42));
          float wind = -1.65*t;
          gl_PointSize = max(8.0, scale*(0.18+seed*0.16));
        #endif
        vec3 p = vec3(position.x+wind, 7.0*(1.0-t), position.z);
        fade = smoothstep(0.,0.1,t)*(1.-smoothstep(0.93,1.,t))*(0.53+seed*0.47);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
      }`,
    fragmentShader: `
      uniform float opacity;
      varying float fade;
      void main(){
        vec2 p = gl_PointCoord-0.5;
        #ifdef SNOW
          float alpha = (1.-smoothstep(0.22,0.5,length(p)))*0.95;
        #else
          float alpha = (1.-smoothstep(0.01,0.062,abs(p.x+0.24*p.y)))*(0.5+p.y)*0.64;
        #endif
        gl_FragColor=vec4(0.84,0.94,1.,alpha*fade*opacity);
      }`,
  });
  const points = new Points(geometry, material);
  points.name = snow ? "snow" : "rain";
  points.visible = false;
  points.frustumCulled = false;
  return {
    points,
    blend(active: boolean, dt: number, snap: boolean) {
      const goal = active ? 1 : 0;
      const step = snap ? 1 : dt * 3;
      opacity.value += Math.max(-step, Math.min(step, goal - opacity.value));
      points.visible = opacity.value > 0;
      return opacity.value !== goal;
    },
  };
}

const puffs = 12;
function smoke(time: { value: number }, scale: { value: number }) {
  const geometry = new BufferGeometry();
  const material = new ShaderMaterial({
    uniforms: { time, scale },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float time, scale;
      varying float fade;
      void main(){
        float indexInStack = mod(float(gl_VertexID), ${puffs}.);
        float t = fract(time*0.32 + position.x*0.28 + indexInStack/${puffs}.);
        vec3 p = position;
        p.y += 1.56*t;
        p.x -= t*t*0.86 + sin(time*2.1+t*6.+position.x)*t*0.16;
        p.z += sin(t*5.+position.z)*t*0.13;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=scale*(0.13+t*0.56);
        fade=smoothstep(0.,0.09,t)*(1.-smoothstep(0.14,1.,t));
      }`,
    fragmentShader: `
      varying float fade;
      void main(){
        float d=length(gl_PointCoord-0.5);
        gl_FragColor=vec4(0.85,0.86,0.89,0.54*fade*(1.-smoothstep(0.22,0.50,d)));
      }`,
  });
  const cloud = new Points(geometry, material);
  cloud.frustumCulled = false;
  cloud.name = "smoke";
  return cloud;
}

function campfire() {
  const fire = new Group();
  fire.name = "campfire";
  fire.position.set(...hearth);
  const base = new Facets();
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10;
    base.cone(
      Math.sin(a) * 0.29,
      0,
      Math.cos(a) * 0.29,
      0.105,
      0.072,
      0.1 + (i % 3) * 0.014,
      i % 2 ? 0x826c57 : 0x9e907e,
      6,
    );
  }
  for (const angle of [-0.65, 0.65]) {
    base.place(0, 0, 0, angle, 1, () => base.box(0, 0.06, 0, 0.49, 0.09, 0.105, 0x64351e));
  }
  const logs = new Mesh(base.finish(), new MeshLambertMaterial({ vertexColors: true }));
  const cone = new ConeGeometry(1, 1, 6);
  cone.translate(0, 0.5, 0);
  const amber = new MeshBasicMaterial({ color: 0xff5212 });
  const gold = new MeshBasicMaterial({ color: 0xffdb40 });
  const flames = Array.from({ length: 7 }, (_, i) => {
    const flame = new Mesh(cone, i % 2 || i === 6 ? gold : amber);
    flame.position.set(i ? 0.126 * Math.sin(i) : 0, 0.105, i ? 0.126 * Math.cos(i) : 0);
    return flame;
  });
  const circle = new CircleGeometry(1.04, 24);
  const colors = new Float32BufferAttribute(
    new Float32Array(circle.getAttribute("position").count * 3),
    3,
  );
  colors.setXYZ(0, 1, 0.21, 0.018);
  circle.setAttribute("color", colors);
  const glow = new Mesh(
    circle,
    new MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  glow.rotation.x = -Math.PI / 2;
  fire.add(logs, glow, ...flames);
  return {
    fire,
    update(t: number, wet: boolean) {
      const intensity = 0.89 + 0.12 * Math.sin(t * 8) + 0.08 * Math.cos(t * 15);
      glow.material.opacity = intensity * (wet ? 0.34 : 0.56);
      flames.forEach((f, i) => {
        const r = i ? 0.084 : 0.15;
        const height =
          (i ? 0.35 : 0.53) + 0.09 * Math.sin(t * 9 + i * 4) + 0.06 * Math.cos(t * 13 + i);
        f.scale.set(r, height * intensity * (wet ? 0.7 : 1), r);
        f.rotation.z = 0.16 + 0.21 * Math.sin(t * 6 + i);
      });
    },
    dispose() {
      cone.dispose();
      amber.dispose();
      gold.dispose();
      logs.geometry.dispose();
      logs.material.dispose();
      circle.dispose();
      glow.material.dispose();
    },
  };
}

export function atmosphere() {
  const group = new Group();
  const time = { value: 0 },
    scale = { value: 60 };
  const rain = shower(false, time, scale),
    snow = shower(true, time, scale);
  const cloud = smoke(time, scale);
  const camp = campfire();
  group.add(rain.points, snow.points, cloud, camp.fire);
  camp.fire.visible = cloud.visible = false;
  function place(chimneys: Point[], inhabited: boolean) {
    camp.fire.visible = inhabited;
    const sources = inhabited ? [...chimneys, [hearth[0], 0.39, hearth[2]]] : [];
    cloud.visible = sources.length > 0;
    const data: number[] = [];
    for (const point of sources) for (let i = 0; i < puffs; i++) data.push(...point);
    cloud.geometry.dispose();
    cloud.geometry = new BufferGeometry();
    cloud.geometry.setAttribute("position", new Float32BufferAttribute(data, 3));
  }
  return {
    group,
    place,
    scale,
    update(weather: Weather, delta: number, snap: boolean, live: boolean) {
      if (snap) time.value = 0;
      if (live) time.value += delta;
      camp.update(time.value, weather === "rain");
      const wet = rain.blend(weather === "rain", delta, snap);
      const cold = snow.blend(weather === "snow", delta, snap);
      return wet || cold;
    },
    dispose() {
      for (const points of [rain.points, snow.points, cloud]) {
        points.geometry.dispose();
        points.material.dispose();
      }
      camp.dispose();
      group.clear();
    },
  };
}
