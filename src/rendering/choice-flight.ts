import { type Camera, Vector3 } from "three";
import { createImpact, type ChoiceImpact } from "./choice-impact";
import type { Landmark } from "./landmarks";
import type { Building } from "./village";

export interface ChoiceFlight {
  src: string;
  x: number;
  y: number;
  size: number;
  arrivals: readonly Landmark[];
  impact: ChoiceImpact | undefined;
}

// Use the construction clock and project again each frame as the camera moves.
export function launchChoice(
  canvas: HTMLCanvasElement,
  flight: ChoiceFlight,
  buildings: readonly Building[],
) {
  const bounds = canvas.getBoundingClientRect();
  const startX = flight.x - bounds.left,
    startY = flight.y - bounds.top;
  const point = new Vector3();
  const { impact } = flight;
  const targets = impact ? [impact.landmark] : flight.arrivals;
  const paths = targets.flatMap((id, index) => {
    const plot = buildings.find((b) =>
      id
        ? b.landmark === id && (impact !== undefined || b.start === b.end)
        : b.name === impact?.fallback,
    );
    if (!plot) return [];
    const node = document.createElement("span");
    node.className = "choice-flight";
    if (id) node.dataset.landmark = id;
    node.setAttribute("aria-hidden", "true");
    const art = new Image();
    art.src = flight.src;
    art.alt = "";
    art.width = art.height = Math.round(flight.size);
    const ring = document.createElement("span");
    ring.className = "landing-ring";
    const trail = Array.from({ length: 5 }, () => {
      const spark = document.createElement("i");
      node.append(spark);
      return spark;
    });
    node.append(art, ring);
    canvas.after(node);
    const burst = impact ? createImpact(node, impact) : undefined;
    return [{ plot, node, art, ring, trail, index, burst }];
  });
  let elapsed = 0;
  return {
    draw(delta: number, camera: Camera, width: number, height: number) {
      elapsed += delta;
      let active = false;
      for (const { plot, node, art, ring, trail, index, burst } of paths) {
        const travel = 0.7 + index * 0.12;
        const landed = Math.max(0, elapsed - travel);
        const landing = Math.min(1, landed / 0.32);
        if (landed >= (burst ? 1.05 : 0.32)) {
          node.remove();
          continue;
        }
        active = true;
        point
          .set(plot.x, impact && plot.name !== "광장 우물" ? 0.95 : 0.38, plot.z)
          .project(camera);
        const phase = elapsed / travel;
        const t = Math.min(1, phase);
        const arc = 4 * t * (1 - t);
        const dx = ((point.x + 1) * width) / 2 - startX;
        const dy = ((1 - point.y) * height) / 2 - startY;
        const lift = Math.min(125, height * 0.18, Math.max(0, startY * 0.55)) * (1 - index * 0.32);
        const bend = Math.min(76, width * 0.15) * (index ? (dx < 0 ? 0.35 : -1) : 1);
        const x = startX + dx * t + bend * arc;
        const y = startY + dy * t - lift * arc;
        burst?.(landed / 1.05, x, width);
        for (const [i, spark] of trail.entries()) {
          const p = Math.max(0, Math.min(1, phase - 0.065 * (i + 1)));
          const curve = 4 * p * (1 - p);
          const sx = dx * (p - t) + bend * (curve - arc);
          const sy = dy * (p - t) - lift * (curve - arc);
          spark.style.transform = `translate3d(${sx}px,${sy}px,0) rotate(45deg) scale(${1 - i * 0.15})`;
          spark.style.opacity = String(Math.min(1, curve * 2));
        }
        node.style.transform = `translate3d(${x}px,${y}px,0)`;
        art.style.transform = `translate(-50%,-50%) rotate(${(index ? -12 : 12) * arc}deg) scale(${(1 + arc * 0.25 - t * t * 0.55) * (1 - landing)})`;
        art.style.opacity = String(1 - landing);
        ring.style.opacity = String(landing > 0 ? 1 - landing : 0);
        ring.style.transform = `translate(-50%,-50%) scale(${0.25 + landing})`;
      }
      return active;
    },
    dispose() {
      for (const { node } of paths) node.remove();
    },
  };
}
