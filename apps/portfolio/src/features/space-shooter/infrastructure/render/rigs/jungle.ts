import { ellipse, mirrored, polygon, seam, solid, stripe } from '../metal-art';
import { glowDot } from '../neon';
import { type CraftRig } from './rig';

const CHITIN = '#3c5a3a';
const BARK = '#4a3b2a';
const SPORE = '#8dff6a';
const PETAL = '#8a3a6a';

const hornetBody = mirrored([
  [0, 10],
  [4, 4],
  [12, 2],
  [10, -4],
  [3, -6],
  [0, -10],
]);
/** A hornet: a chitin dart on blurred wings, its sting forward. */
export const hornet: CraftRig = {
  extent: 14,
  height: 16,
  silhouette: hornetBody,
  body: (ctx, materials) => {
    solid(ctx, materials, hornetBody, { color: CHITIN, offset: 89 });
    stripe(ctx, hornetBody, [0, -8], [0, 8], 1.6);
  },
  exhausts: [],
  lights: [{ x: 0, y: 8, color: SPORE, phase: 0 }],
  rotors: [{ x: 0, y: -1, radius: 9, blades: 2, speed: 60 }],
};

/** A sporer: a swollen sac studded with glowing spores. */
export const sporer: CraftRig = {
  extent: 22,
  height: 20,
  silhouette: ellipse(0, 0, 15, 13),
  body: (ctx, materials) => {
    solid(ctx, materials, ellipse(0, 0, 15, 13), { color: '#4f6a3a', offset: 90, light: 0.9 });
    for (const [x, y] of [
      [-7, -4],
      [6, -5],
      [0, 5],
      [-5, 6],
      [7, 4],
    ] as const) {
      glowDot(ctx, x, y, 2.4, SPORE);
    }
  },
  exhausts: [],
  lights: [],
  rotors: [],
};

const stalkerBody = mirrored([
  [0, 16],
  [6, 6],
  [14, -2],
  [10, -10],
  [3, -14],
  [0, -12],
]);
/** A stalker: a sleek predator whose skin takes the canopy's colours. */
export const stalker: CraftRig = {
  extent: 20,
  height: 24,
  silhouette: stalkerBody,
  body: (ctx, materials) => {
    solid(ctx, materials, stalkerBody, { color: '#2f4a3f', offset: 91 });
    seam(ctx, [
      [-6, 4],
      [6, 4],
    ]);
    glowDot(ctx, -3, 8, 1.6, SPORE);
    glowDot(ctx, 3, 8, 1.6, SPORE);
  },
  exhausts: [],
  lights: [],
  rotors: [],
};

/** The Root Hive: a gnarled dome of wood where hornets breed. */
export const rootHiveCore: CraftRig = {
  extent: 30,
  height: 50,
  silhouette: polygon(22, 9, 0),
  body: (ctx, materials) => {
    solid(ctx, materials, polygon(22, 9, 0), { color: BARK, offset: 117 });
    for (let index = 0; index < 9; index++) {
      const angle = (index / 9) * Math.PI * 2;
      seam(ctx, [
        [Math.cos(angle) * 8, Math.sin(angle) * 8],
        [Math.cos(angle) * 20, Math.sin(angle) * 20],
      ]);
    }
    glowDot(ctx, 0, 0, 7, SPORE);
  },
  exhausts: [],
  lights: [],
  rotors: [],
};

/** A spore bulb on a root, shielding the hive or the Mother; it breaks off to hunt. */
export const bulb: CraftRig = {
  extent: 12,
  height: 50,
  silhouette: ellipse(0, 0, 8, 8),
  body: (ctx, materials) => {
    solid(ctx, materials, ellipse(0, 0, 8, 8), { color: '#4f6a3a', offset: 118 });
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: SPORE, phase: 0 }],
  rotors: [],
};

/** The Forest Mother closed: a great bud of bark and leaf. */
export const motherBud: CraftRig = {
  extent: 32,
  height: 56,
  silhouette: ellipse(0, 0, 22, 26),
  body: (ctx, materials) => {
    solid(ctx, materials, ellipse(0, 0, 22, 26), { color: '#3f5a2a', offset: 119 });
    for (const x of [-12, 0, 12]) {
      seam(ctx, [
        [x * 0.3, -24],
        [x, 24],
      ]);
    }
    glowDot(ctx, 0, 6, 5, SPORE);
  },
  exhausts: [],
  lights: [],
  rotors: [],
};

/** The Forest Mother in bloom: petals open round a glowing heart. */
export const motherBloom: CraftRig = {
  extent: 40,
  height: 56,
  silhouette: polygon(32, 8, 0),
  body: (ctx, materials) => {
    for (let index = 0; index < 8; index++) {
      const angle = (index / 8) * Math.PI * 2;
      solid(ctx, materials, ellipse(Math.cos(angle) * 20, Math.sin(angle) * 20, 11, 11), {
        color: PETAL,
        offset: 120 + index,
      });
    }
    solid(ctx, materials, ellipse(0, 0, 14, 14), { color: '#3f5a2a', offset: 128 });
    glowDot(ctx, 0, 0, 8, SPORE);
  },
  exhausts: [],
  lights: [],
  rotors: [],
};
