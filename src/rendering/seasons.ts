import { type BufferGeometry, Color } from "three";
import type { seasonOf } from "./landscape";

type Season = ReturnType<typeof seasonOf>;
// Summer is the original mesh colour. Preserve the dry and healthy vegetation bands.
const shades = new Map<number, Record<Season, Color>>();
function palette(summer: number, spring: number, autumn: number, winter: number) {
  shades.set(summer, {
    봄: new Color(spring),
    여름: new Color(summer),
    가을: new Color(autumn),
    겨울: new Color(winter),
  });
}

// Meadow, grass tufts and turf at the cliff edge.
palette(0x88a34c, 0x9ec560, 0xc08843, 0xc4d8df);
palette(0x8da953, 0xacd56e, 0xd99b4a, 0xddeaf0);
palette(0x8ba84f, 0xa2cc5c, 0xc99143, 0xd3e4ed);
palette(0x95af50, 0xb2d96e, 0xd9a251, 0xe7f1f5);
palette(0x74883e, 0x78a847, 0xb16a36, 0xb5d2db);
palette(0xdacf68, 0xffefad, 0xeab951, 0xf6fcff);
palette(0x79934b, 0x88b34c, 0xa17945, 0xa5bec6);
for (const grass of [0xa3a549, 0xaab451, 0x989d45, 0xbaba5a])
  palette(grass, 0xbac566, 0xcf9041, 0xc6d6d7);
for (const grass of [0xb39058, 0xc5a864, 0xb99c58, 0xc8ab68])
  palette(grass, 0xc8b571, 0xc98e52, 0xbdbeb6);

// Blossom, copper leaves and snow on the upper tiers of evergreens.
palette(0xc78326, 0xe58892, 0xbc3c20, 0x8395a6);
palette(0xf0b532, 0xffc7cb, 0xff691b, 0xe2ecf6);
palette(0xb56b22, 0xcf9377, 0x9b4326, 0x8f8583);
palette(0xd09326, 0xffbe9c, 0xe26024, 0xc6d0db);
palette(0x1b694b, 0x3b894a, 0x355641, 0x204858);
palette(0x286046, 0x307c50, 0x824020, 0x235665);
palette(0x328356, 0x5da847, 0xb56622, 0x659ca7);
palette(0x307e57, 0x479a51, 0x457545, 0x5a8799);
palette(0x459250, 0x79b543, 0x81913c, 0xc3dfe8);
palette(0x579949, 0x92c94b, 0xf3a22e, 0xd7edf3);
palette(0xc2943a, 0xa8a43e, 0xd56e26, 0xc3d1d7);
palette(0x719643, 0xf2a7af, 0xdb6426, 0xc0d5df);
palette(0x507b37, 0x73a048, 0x964126, 0x638091);
palette(0x68813e, 0xb6cc58, 0xc28f22, 0xe0eef4);
for (const roof of [0xc04c27, 0xe67638, 0xab3b24, 0xd65525, 0xad5831, 0xc34122])
  palette(roof, roof, roof, 0xe2e6ee);

// Group by pigment once when a static layer is built. Recolour only on transitions.
export function seasonalLayer(geometry: BufferGeometry, season: Season) {
  const attr = geometry.getAttribute("color");
  const groups = new Map<number, { indices: number[]; color: Color; target: Color }>();
  const sample = new Color();
  for (let i = 0; i < attr.count; i += 3) {
    const key = sample.fromBufferAttribute(attr, i).getHex();
    const paint = shades.get(key);
    if (!paint) continue;
    let group = groups.get(key);
    if (!group) {
      group = { indices: [], color: paint[season].clone(), target: paint[season] };
      groups.set(key, group);
    }
    group.indices.push(i);
  }
  function apply(blend: number) {
    for (const { color, target, indices } of groups.values()) {
      color.lerp(target, blend);
      for (const i of indices) {
        for (let j = i; j < i + 3; j++) attr.setXYZ(j, color.r, color.g, color.b);
      }
    }
    attr.needsUpdate = true;
  }
  apply(1);
  return {
    change(next: Season) {
      for (const [key, group] of groups) {
        const paint = shades.get(key);
        if (paint) group.target = paint[next];
      }
    },
    apply,
  };
}
