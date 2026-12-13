import {
  barrel,
  box,
  ellipse,
  LIVERY,
  mirrored,
  polygon,
  rivets,
  seam,
  solid,
  stripe,
} from '../metal-art';
import { RUST } from '../turrets-mars';
import { type CraftRig, NAV_RED, ORANGE } from './rig';

const coreHull = mirrored([
  [0, 22],
  [14, 18],
  [18, -6],
  [14, -26],
  [0, -30],
]);
/** The Dust Borer's middle: a long armoured body with engine housings at the back. */
export const borerCore: CraftRig = {
  extent: 34,
  height: 56,
  silhouette: coreHull,
  body: (ctx, materials) => {
    solid(ctx, materials, coreHull, { color: RUST, offset: 90 });
    for (const y of [-18, -6, 6]) {
      seam(ctx, [
        [-16, y],
        [16, y],
      ]);
    }
    stripe(ctx, coreHull, [0, -26], [0, 18], 3);
    solid(ctx, materials, ellipse(0, -2, 7, 7), {
      material: 'tread',
      color: LIVERY.steel,
      tile: 16,
    });
    rivets(ctx, [
      [-12, -20],
      [12, -20],
      [-12, 12],
      [12, 12],
    ]);
  },
  exhausts: [
    { x: -7, y: -29, length: -16, width: 4 },
    { x: 7, y: -29, length: -16, width: 4 },
  ],
  lights: [{ x: 0, y: -2, color: ORANGE, phase: 0 }],
  rotors: [],
};

/** One side section, drawn for the right; the left is its mirror. */
const flankOf = (mirror: -1 | 1): CraftRig => {
  const shape = (ctx: CanvasRenderingContext2D): void => {
    ctx.beginPath();
    ctx.moveTo(-8 * mirror, 20);
    ctx.lineTo(10 * mirror, 12);
    ctx.lineTo(14 * mirror, -10);
    ctx.lineTo(4 * mirror, -24);
    ctx.lineTo(-8 * mirror, -20);
    ctx.closePath();
  };
  return {
    extent: 26,
    height: 56,
    silhouette: shape,
    body: (ctx, materials) => {
      solid(ctx, materials, shape, { color: LIVERY.armour, offset: 91 + mirror });
      stripe(ctx, shape, [mirror * 2, -16], [mirror * 10, 8], 2.4);
      rivets(ctx, [
        [mirror * 2, -12],
        [mirror * 6, 4],
      ]);
    },
    exhausts: [],
    lights: [{ x: mirror * 12, y: -4, color: NAV_RED, phase: mirror }],
    rotors: [],
  };
};
export const borerFlankLeft = flankOf(-1);
export const borerFlankRight = flankOf(1);

const drillCone = mirrored([
  [0, 20],
  [12, -8],
  [10, -14],
  [0, -12],
]);
/** The drill head: a ribbed cone whose cutters spin. */
export const drillHead: CraftRig = {
  extent: 22,
  height: 56,
  silhouette: drillCone,
  body: (ctx, materials) => {
    solid(ctx, materials, drillCone, { material: 'tread', color: '#a09080', tile: 18, light: 1.2 });
    for (let index = 0; index < 4; index++) {
      const y = -6 + index * 6;
      const half = 11 - index * 2.6;
      seam(ctx, [
        [-half, y],
        [half, y + 3],
      ]);
    }
  },
  exhausts: [],
  lights: [],
  rotors: [{ x: 0, y: -10, radius: 9, blades: 3, speed: 14 }],
};

/** A mortar tube on the Borer's back. */
export const borerMortar: CraftRig = {
  extent: 14,
  height: 56,
  silhouette: polygon(9, 8, Math.PI / 8),
  body: (ctx, materials) => {
    solid(ctx, materials, polygon(9, 8, Math.PI / 8), { color: RUST, offset: 93 });
    barrel(ctx, 0, -2, 6, 6);
  },
  exhausts: [],
  lights: [],
  rotors: [],
};

/** A rail gun that slides out on the Borer's flank. */
export const borerRailgun: CraftRig = {
  extent: 16,
  height: 56,
  silhouette: box(-6, -8, 12, 16, 2),
  body: (ctx, materials) => {
    barrel(ctx, -2, 4, 1.8, 16);
    barrel(ctx, 2, 4, 1.8, 16);
    solid(ctx, materials, box(-6, -8, 12, 14, 2), { color: LIVERY.armour, offset: 94 });
  },
  exhausts: [],
  lights: [{ x: 0, y: -4, color: '#d6ecff', phase: 0 }],
  rotors: [],
};
