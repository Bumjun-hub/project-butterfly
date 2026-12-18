import { BufferGeometry, Color, Float32BufferAttribute } from "three";

export type Point = [number, number, number];
export const tau = Math.PI * 2;
export function element<T>(items: readonly T[], index: number): T {
  const value = items[index];
  if (value === undefined) throw new RangeError("Invalid mesh index");
  return value;
}
export function ring(count: number, point: (angle: number, i: number) => Point): Point[] {
  return Array.from({ length: count }, (_, i) => point((tau * i) / count, i));
}

// Bake the small parts into one flat-shaded vertex buffer per independently changing layer.
export class Facets {
  constructor(
    private lights?: Point[],
    private chimneys?: Point[],
  ) {}

  chimney(x: number, y: number, z: number) {
    this.chimneys?.push(this.transform([x, y, z]));
  }

  lamp(x: number, y: number, z: number) {
    this.lights?.push(this.transform([x, y, z]));
  }

  private positions: number[] = [];
  private colors: number[] = [];
  private color = new Color();
  private transform = (p: Point) => p;
  place(x: number, y: number, z: number, angle: number, size: number, build: () => void) {
    const parent = this.transform,
      c = Math.cos(angle) * size,
      s = Math.sin(angle) * size;
    this.transform = ([a, b, d]) => parent([x + c * a + s * d, y + b * size, z - s * a + c * d]);
    build();
    this.transform = parent;
  }
  tri(color: number, a: Point, b: Point, c: Point) {
    this.color.setHex(color);
    for (const p of [a, b, c]) {
      this.positions.push(...this.transform(p));
      this.colors.push(this.color.r, this.color.g, this.color.b);
    }
  }
  quad(color: number, a: Point, b: Point, c: Point, d: Point) {
    this.tri(color, a, b, c);
    this.tri(color, a, c, d);
  }
  join(a: Point[], b: Point[], color: number | ((i: number) => number)) {
    for (let i = 0; i < a.length; i++) {
      const next = (i + 1) % a.length;
      this.quad(
        typeof color === "number" ? color : color(i),
        element(a, i),
        element(b, i),
        element(b, next),
        element(a, next),
      );
    }
  }
  cap(points: Point[], center: Point, color: number | ((i: number) => number)) {
    points.forEach((p, i) => {
      this.tri(
        typeof color === "number" ? color : color(i),
        center,
        element(points, (i + 1) % points.length),
        p,
      );
    });
  }
  // Base coordinates and full dimensions.
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number) {
    const base = (level: number): [Point, Point, Point, Point] => [
      [x - w / 2, level, z - d / 2],
      [x + w / 2, level, z - d / 2],
      [x + w / 2, level, z + d / 2],
      [x - w / 2, level, z + d / 2],
    ];
    const a = base(y),
      b = base(y + h);
    this.join(a, b, color);
    this.quad(color, b[0], b[3], b[2], b[1]);
    this.quad(color, ...a);
  }
  cone(x: number, y: number, z: number, r: number, top: number, h: number, color: number, n = 7) {
    const circle = (radius: number, level: number) =>
      ring(n, (a) => [x + radius * Math.cos(a), level, z + radius * Math.sin(a)]);
    const base = circle(r, y);
    if (!top) this.cap(base, [x, y + h, z], color);
    else {
      const upper = circle(top, y + h);
      this.join(base, upper, color);
      this.cap(upper, [x, y + h, z], color);
    }
  }
  get triangleCount() {
    return this.positions.length / 9;
  }
  finish() {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }
}
