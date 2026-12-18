import type { WorldState } from "@/engine";
import { seasonOf } from "./landscape";

// Orthographic map illustration. Its local sampler never touches either simulation RNG.
export function paintIsland(ctx: CanvasRenderingContext2D, world: WorldState, month = 0) {
  const season = seasonOf(month);
  const { resources, stats, age, weather } = world;
  let seed = world.seed ^ 0x85ebca6b;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const pick = (colors: readonly string[]) =>
    colors[Math.floor(random() * colors.length)] ?? colors[0] ?? "#fff";
  const tau = Math.PI * 2;
  const path = (pts: number[]) => {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i] ?? 0, pts[i + 1] ?? 0);
  };
  const poly = (color: string, ...pts: number[]) => {
    path(pts);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  const line = (color: string, width: number, ...pts: number[]) => {
    path(pts);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  const dot = (color: string, x: number, y: number, w: number, h = w) => {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, tau);
    ctx.fillStyle = color;
    ctx.fill();
  };
  const local = (x: number, y: number, scale: number, draw: () => void) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    draw();
    ctx.restore();
  };
  ctx.clearRect(0, 0, 1000, 700);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const outline: number[] = [];
  for (let i = 0; i < 116; i++) {
    const a = (i * tau) / 116;
    const radius =
      1 +
      Math.sin(a * 6) * 0.046 +
      Math.cos(a * 9) * 0.045 +
      Math.cos(a * 17) * 0.02 +
      random() * 0.045;
    outline.push(498 + 392 * radius * Math.cos(a), 364 + 206 * radius * Math.sin(a));
  }
  function shore(scale: number, offset: number, color: string, stroke = 0) {
    ctx.save();
    ctx.translate(498, 364 + offset);
    ctx.scale(scale, scale);
    ctx.translate(-498, -364);
    path(outline);
    ctx.closePath();
    if (stroke) {
      ctx.strokeStyle = color;
      ctx.lineWidth = stroke;
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.restore();
  }
  // Shoals, fine soundings and glints around the coast.
  shore(1.18, 29, "#3a9a9d15");
  shore(1.13, 30, "#51bdbb18");
  shore(1.075, 32, "#56b1a54d");
  shore(1.22, 29, "#8edbd327", 1);
  shore(1.145, 29, "#a4e8db42", 1.2);
  shore(1.045, 35, "#8cd1be99", 2);
  shore(1.018, 32, "#b3e1c5", 3);
  for (let i = 0; i < 510; i++) {
    const a = random() * tau,
      r = 1 + random() * 0.33,
      x = 498 + 384 * r * Math.cos(a),
      y = 398 + 206 * r * Math.sin(a);
    dot(
      pick(["#86dfd34a", "#defae54a", "#6bcebc77"]),
      x,
      y,
      random() * 10 + 1,
      0.3 + random() * 0.7,
    );
  }
  shore(1, 33, "#534a3c");
  for (let i = 0; i < outline.length; i += 2) {
    const x = outline[i] ?? 0,
      y = outline[i + 1] ?? 0,
      b = outline[(i + 2) % outline.length] ?? 0,
      d = outline[(i + 3) % outline.length] ?? 0;
    const light = y < d;
    poly(light ? "#817054" : "#655843", x, y, b, d, b, d + 32, x, y + 32);
    poly(light ? "#a08a63" : "#75674e", x, y, b, d, b, d + 18, x + 5, y + 29);
    poly(light ? "#bc9c6a" : "#968059", x, y, b, d, x, y + 18);
  }
  shore(1, 10, "#c9aa74");
  shore(1, 4, "#ead399");
  shore(0.985, 0, "#899858");
  const dry = stats.environment < 42;
  const turf = { 봄: "#b0d471", 여름: "#a0ae60", 가을: "#d29544", 겨울: "#dae8ed" };
  shore(0.965, -2, dry && season !== "겨울" ? "#b5a65e" : turf[season]);
  ctx.save();
  path(outline);
  ctx.clip();
  for (let i = 0; i < 270; i++) {
    const x = random() * 830 + 83,
      y = random() * 450 + 120,
      w = random() * 65;
    poly(
      pick(["#4c733028", "#fff9a01c", "#5f873d32", "#d7bb5b38"]),
      x,
      y,
      x + w,
      y - w * 0.45,
      x + w * 2,
      y,
      x + w * 1.2,
      y + w * 0.44,
    );
  }
  for (let i = 0; i < 2150; i++) {
    const x = random() * 830 + 83,
      y = random() * 440 + 130;
    dot(pick(["#61773372", "#f3e590ab", "#446e353d"]), x, y, 1 + random() * 2, 0.8);
  }
  const tracks = [
    [232, 360, 410, 403, 548, 347, 698, 418, 817, 381],
    [495, 271, 562, 343, 516, 404, 648, 477, 654, 561],
    [400, 404, 379, 462, 464, 507, 600, 452],
    [558, 341, 659, 305, 762, 332],
  ];
  for (const route of tracks) {
    line("#8b7b4380", 15, ...route);
    line("#ddc078", 12, ...route);
    line("#edce886e", 7, ...route);
  }
  const river = [
    423, 210, 394, 265, 416, 293, 374, 324, 386, 365, 326, 422, 349, 463, 305, 530, 305, 592,
  ];
  line("#5b733e", 44, ...river);
  line("#ead190", 38, ...river);
  line("#438d88", 32, ...river);
  line("#65bdb1", 23, ...river);
  line("#99dbbe", 1.5, 415, 282, 406, 298, 367, 325, 378, 360, 316, 419, 340, 465, 305, 511);
  ctx.restore();
  // Follow the seed-dependent shore so the stream flows over the cliff.
  for (let i = 2; i < outline.length; i += 2) {
    const left = outline[i] ?? 0,
      right = outline[i - 2] ?? 0;
    const y = outline[i + 1] ?? 0,
      prev = outline[i - 1] ?? 0;
    if (y < 400 || left > 305 || right <= 305) continue;
    const bank = y + ((prev - y) * (305 - left)) / (right - left);
    poly("#418e8b", 290, bank - 5, 320, bank - 5, 322, bank + 35, 287, bank + 35);
    for (let k = 0; k < 7; k++) {
      line(
        k % 2 ? "#b1e2cc" : "#6ec6b9",
        4,
        293 + k * 4,
        bank - 6 - (k % 3) * 3,
        291 + k * 4.5,
        bank + 34,
      );
      dot("#d4f2dc", 288 + k * 5.5, bank + 34 + (k % 3), 6, 4);
    }
    break;
  }
  function rock(x: number, y: number, s: number) {
    local(x, y, s, () => {
      dot("#2b424462", 4, 1, 14, 5);
      poly("#68736a", -11, 0, -7, -10, 3, -13, 12, -5, 10, 2, 1, 5);
      poly("#a2a184", -11, 0, -7, -10, 3, -13, 0, -3);
      poly("#c7c09d", -7, -10, 3, -13, 10, -7, 0, -5);
    });
  }
  function mountain(x: number, y: number, s: number) {
    local(x, y, s, () => {
      poly(
        "#47594f",
        -132,
        1,
        -64,
        -68,
        -38,
        -108,
        0,
        -158,
        28,
        -110,
        53,
        -98,
        92,
        -36,
        140,
        6,
        70,
        18,
        -40,
        24,
      );
      poly("#879078", -132, 1, -64, -68, -38, -108, 0, -158, -20, -75, -76, -11);
      poly("#b8b492", -38, -108, 0, -158, -27, -46, -68, -2, -49, -67);
      poly("#657466", 0, -158, 28, -110, 47, -45, 23, -56, 2, -30, -27, -46);
      poly("#394f49", 15, -93, 92, -36, 140, 6, 56, -2);
      poly("#879180", 28, -110, 53, -98, 92, -36, 70, -55);
      poly(
        "#f6efd6",
        -55,
        -82,
        -38,
        -108,
        0,
        -158,
        28,
        -110,
        50,
        -96,
        66,
        -75,
        35,
        -90,
        26,
        -83,
        4,
        -108,
        -4,
        -86,
        -15,
        -104,
        -41,
        -85,
        -32,
        -101,
      );
      poly(
        "#c3d2c4",
        0,
        -158,
        28,
        -110,
        50,
        -96,
        66,
        -75,
        35,
        -90,
        26,
        -83,
        4,
        -108,
        -4,
        -86,
        -9,
        -113,
      );
      poly("#a5ad8b", -120, 2, -72, -35, -78, -15, -36, -40, -64, 15);
      poly("#738064", -78, 8, -30, -39, 0, -11, 24, -31, 78, 16, -6, 32);
    });
  }
  const sprites: { y: number; draw: () => void }[] = [];
  function tree(x: number, y: number, s: number, leaf = false) {
    sprites.push({
      y,
      draw: () =>
        local(x, y, s, () => {
          dot("#36462755", 7, 0, 14, 4);
          line("#59422a", 3, 0, 0, 0, -15);
          if (leaf) {
            const tone =
              ["#bf792e", "#c99633", "#acb14c", "#de9a30"][Math.floor(x + y) % 4] ?? "#bf792e";
            poly("#876622", -12, -12, -14, -24, -4, -36, 10, -32, 15, -18, 11, -10, 1, -5);
            poly(tone, -12, -12, -14, -24, -4, -36, 10, -32, 6, -15, -4, -8);
            poly("#f6ca59", -14, -24, -4, -36, 10, -32, -1, -24);
            return;
          }
          const colors =
            season === "겨울"
              ? ["#538190", "#a4c2cc", "#cbdde1"]
              : dry
                ? ["#768246", "#506f49", "#63784a"]
                : ["#32654b", "#538143", "#3b7654", "#3d7555"];
          const tone = colors[Math.floor(x + y) % colors.length] ?? "#32654b";
          for (let k = 0; k < 3; k++) {
            const base = -5 - k * 9,
              top = base - 25,
              w = 14 - k * 3;
            poly("#204839", -w, base, 0, top, w, base, 0, base + 4);
            poly(tone, -w, base, 0, top, 2, base + 3);
            poly("#baca5e87", -w, base, 0, top, -5, base - 5);
          }
        }),
    });
  }
  function grove(x: number, y: number, w: number, h: number, n: number) {
    for (let i = 0; i < n; i++) {
      const angle = random() * tau,
        r = Math.sqrt(random()),
        tx = x + Math.cos(angle) * w * r,
        ty = y + Math.sin(angle) * h * r;
      const show = random() * 100 < stats.environment + 12,
        scale = 0.55 + random() * 0.8,
        leaf = random() < 0.13;
      if (show) tree(tx, ty, scale, leaf);
      else if (i % 3 === 0) rock(tx, ty, 0.6);
    }
  }
  for (let i = 0; i < 30; i++) {
    const a = i * 0.73,
      r = 1.15 + 0.11 * random();
    rock(498 + 390 * Math.cos(a) * r, 395 + 196 * Math.sin(a) * r, 0.4 + random() * 0.93);
  }
  mountain(500, 212, 0.87);
  mountain(357, 248, 1.16);
  mountain(230, 277, 0.6);
  grove(259, 287, 93, 44, 60);
  grove(530, 234, 105, 37, 64);
  grove(697, 269, 80, 33, 48);
  grove(792, 347, 66, 56, 37);
  grove(204, 388, 61, 45, 28);
  grove(416, 489, 47, 24, 14);
  grove(571, 527, 33, 15, 15);
  grove(737, 457, 55, 24, 22);
  function field(x: number, y: number, s: number) {
    local(x, y, s, () => {
      poly("#786834", -62, 0, 1, -30, 62, 0, 0, 31);
      poly("#e5b442", -58, 0, 1, -28, 58, 0, 0, 28);
      for (let j = 0; j < 9; j++) {
        const dx = j * 6,
          dy = j * 3;
        line("#9c7029", 3, -50 + dx, -dy, dx, 25 - dy);
        line("#ffe17a", 2.5, -51 + dx, -dy - 2, dx, 23 - dy);
      }
      for (let i = 0; i < 5; i++) {
        const a = i * 14;
        line("#856133", 2, -58 + a, a * 0.5, -58 + a, a * 0.5 - 8);
      }
      line("#ffe2a0", 1.6, -58, -6, -2, 22);
    });
  }
  field(266, 338, 0.92);
  field(470, 449, 1.1);
  field(543, 482, 0.96);
  if (age !== "settlement" || resources.territory > 1) {
    field(717, 363, 1.1);
    field(624, 421, 0.85);
  }
  // Bridge over the western stream.
  local(355, 397, 1, () => {
    line("#5d4127", 29, -27, -13, 28, 14);
    for (let i = -5; i <= 5; i++)
      line(i % 2 ? "#c68f55" : "#e1b374", 5, i * 5 - 9, i * 2.5 + 9, i * 5 + 10, i * 2.5 - 10);
    for (const side of [-1, 1]) {
      for (let i = -1; i <= 1; i++)
        line(
          "#78522d",
          3,
          i * 26 + side * 10,
          i * 13 - side * 10,
          i * 26 + side * 10,
          i * 13 - side * 10 - 11,
        );
      line("#966139", 2.7, -26 + side * 10, -22 - side * 10, 26 + side * 10, 4 - side * 10);
    }
  });
  function house(x: number, y: number, s: number, style = 0) {
    sprites.push({
      y,
      draw: () =>
        local(x, y, s, () => {
          const tiled = style === 1 || age === "urban";
          const slate = style === 2;
          const roof = slate ? "#617c86" : tiled ? "#c05531" : "#d7923e";
          const edge = slate ? "#384c56" : tiled ? "#8c3925" : "#87502c";
          poly("#59442654", -32, -4, 2, -18, 54, 0, 20, 16);
          poly("#bb8858", -28, -25, 0, -39, 28, -25, 28, 0, 0, 14, -28, 0);
          poly("#ffe0a1", -28, -25, 0, -12, 0, 14, -28, 0);
          poly("#d1a16b", 0, -12, 14, -39, 28, -25, 28, 0, 0, 14);
          for (const i of [-27, -2, 2, 27])
            line("#6e422a", 3, i, -12 - Math.abs(i) * 0.5, i, 13 - Math.abs(i) * 0.5);
          poly("#513623", 9, 9, 9, -7, 18, -11, 18, 5);
          for (const i of [-22, -11]) {
            poly(
              "#71442e",
              i,
              -15 + (i + 22) * 0.5,
              i + 6,
              -12 + (i + 22) * 0.5,
              i + 6,
              -5 + (i + 22) * 0.5,
              i,
              -8 + (i + 22) * 0.5,
            );
          }
          poly(edge, -35, -25, -14, -56, 17, -41, 34, -25, 30, -22, 16, -35, -2, -7, -35, -22);
          poly(roof, -35, -26, -15, -57, 18, -41, -2, -10);
          poly(edge, 18, -41, 34, -25, 31, -22, 15, -34);
          line("#ffca77", 2.7, -15, -57, 18, -41);
          for (let i = 0; i < 5; i++)
            line("#ffdc8c50", 1.6, -30 + i * 6, -26 + i * 3, -13 + i * 6, -53 + i * 3);
          if (style === 1) {
            line("#694531", 1.9, 0, -50, 0, -80);
            poly("#c64226", 1, -80, 23, -74, 1, -66);
            poly("#ffcd61", 1, -80, 6, -78, 6, -69, 1, -66);
          }
        }),
    });
  }
  house(514, 330, 1.55, 1);
  house(615, 326, 1, 2);
  house(449, 371, 0.97);
  house(562, 404, 1.05, 1);
  house(672, 386, 0.89);
  house(607, 477, 0.84, 2);
  const plots = [
    [469, 291],
    [640, 283],
    [493, 396],
    [701, 315],
    [445, 420],
    [689, 460],
    [737, 407],
    [559, 273],
    [585, 365],
    [315, 308],
    [277, 401],
    [667, 425],
  ];
  const count = Math.min(plots.length, Math.max(0, Math.floor((resources.population - 100) / 26)));
  for (const [i, plot] of plots.slice(0, count).entries())
    house(plot[0] ?? 0, plot[1] ?? 0, 0.69 + (i % 3) * 0.1, i % 3);
  if (age !== "settlement") {
    sprites.push({
      y: 366,
      draw: () =>
        local(733, 360, 1, () => {
          poly("#fff0c4", -17, 1, -11, -49, 10, -51, 17, 1, 0, 8);
          poly("#bd8556", 0, 8, 1, -49, 10, -51, 17, 1);
          poly("#af442b", -19, -45, 0, -72, 20, -48, 0, -40);
          local(-6, -39, 1, () => {
            ctx.rotate(0.5);
            for (let i = 0; i < 4; i++) {
              line("#674628", 3, 0, 0, 0, -37);
              poly("#fff3c8", 1, -10, 9, -10, 9, -37, 1, -37);
              ctx.rotate(Math.PI / 2);
            }
            dot("#744830", 0, 0, 4);
          });
        }),
    });
  }
  if (age === "urban") house(586, 278, 1.6, 2);
  for (let i = 0; i < 16; i++) {
    const a = random() * tau;
    const x = 527 + 200 * Math.cos(a),
      y = 365 + 107 * Math.sin(a);
    if ((x < 369 && y > 364) || (y > 425 && x < 640)) continue;
    tree(x, y, 0.6 + random() * 0.45, i % 4 === 0);
  }
  sprites.sort((a, b) => a.y - b.y);
  for (const sprite of sprites) sprite.draw();
  // Quay and lateen-rigged boat.
  for (let i = 0; i < 11; i++)
    line(i % 2 ? "#a27043" : "#ba8655", 5.4, 634 + i * 4, 545 + i * 3, 655 + i * 4, 535 + i * 3);
  for (const i of [0, 5, 10])
    for (const j of [0, 20])
      line(
        "#634930",
        4,
        634 + i * 4 + j,
        545 + i * 3 - j * 0.5,
        634 + i * 4 + j,
        534 + i * 3 - j * 0.5,
      );
  function boat(x: number, y: number, s: number) {
    local(x, y, s, () => {
      dot("#153d44a0", 3, 4, 34, 6);
      poly("#643c29", -32, -8, 0, -1, 32, -13, 22, 1, 0, 7, -23, 2);
      line("#d9995a", 3, -32, -9, 0, -3, 31, -13);
      line("#6e4f31", 2, 0, -6, 0, -61);
      poly("#fff3ca", -3, -54, -30, -14, -4, -8);
      poly("#d3b078", 3, -44, 26, -17, 4, -11);
      poly("#eb7440", 0, -61, 14, -57, 0, -53);
      line("#afdfd290", 1, -31, 6, -13, 8, 8, 8, 36, 3);
    });
  }
  boat(724, 564, 0.87);
  boat(61, 283, 0.64);
  if (weather === "rain") {
    for (let i = 0; i < 380; i++) {
      const x = 70 + random() * 855,
        y = 110 + random() * 470;
      line("#dcefe659", 1, x, y, x - 4, y + 10);
    }
  }
}
