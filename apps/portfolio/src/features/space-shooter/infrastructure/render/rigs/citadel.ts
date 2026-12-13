import { barrel, box, LIVERY, polygon, rivets, seam, solid, stripe } from '../metal-art';
import { glowStroke, TAU } from '../neon';
import { type CraftRig, NAV_RED } from './rig';

const LUNAR_GREY = '#9aa0a6';
const LASER_RED = '#ff4646';
const EMP_BLUE = '#5ab8ff';

const keep = box(-20, -26, 40, 44, 4);
/** The Citadel's keep: a square armoured block with a reactor window. */
export const citadelKeep: CraftRig = {
  extent: 30,
  height: 60,
  silhouette: keep,
  body: (ctx, materials) => {
    solid(ctx, materials, keep, { color: LUNAR_GREY, offset: 97, light: 1.05 });
    for (const y of [-14, 0]) {
      seam(ctx, [
        [-20, y],
        [20, y],
      ]);
    }
    stripe(ctx, keep, [-18, 12], [18, 12], 3);
    solid(ctx, materials, polygon(7, 8, Math.PI / 8), {
      material: 'tread',
      color: LIVERY.steel,
      tile: 14,
    });
    rivets(ctx, [
      [-16, -22],
      [16, -22],
      [-16, 14],
      [16, 14],
    ]);
  },
  exhausts: [
    { x: -10, y: -26, length: -14, width: 4 },
    { x: 10, y: -26, length: -14, width: 4 },
  ],
  lights: [{ x: 0, y: -8, color: LASER_RED, phase: 0 }],
  rotors: [],
};

const wallOf = (mirror: -1 | 1): CraftRig => {
  const shape = box(mirror < 0 ? -10 : -6, -20, 16, 38, 3);
  return {
    extent: 24,
    height: 60,
    silhouette: shape,
    body: (ctx, materials) => {
      solid(ctx, materials, shape, { color: LIVERY.armour, offset: 98 + mirror });
      for (const y of [-12, 0, 12]) {
        seam(ctx, [
          [-8, y],
          [8, y],
        ]);
      }
    },
    exhausts: [],
    lights: [{ x: mirror * 6, y: -16, color: NAV_RED, phase: mirror }],
    rotors: [],
  };
};
export const citadelWallLeft = wallOf(-1);
export const citadelWallRight = wallOf(1);

/** A laser tower that rises from the Citadel's roof. */
export const laserTower: CraftRig = {
  extent: 14,
  height: 60,
  silhouette: polygon(8, 6, 0),
  body: (ctx, materials) => {
    barrel(ctx, 0, 4, 2.6, 12);
    solid(ctx, materials, polygon(8, 6, 0), { color: LUNAR_GREY, offset: 100 });
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: LASER_RED, phase: 0 }],
  rotors: [],
};

/** An EMP mortar on the Citadel's flank. */
export const empGun: CraftRig = {
  extent: 14,
  height: 60,
  silhouette: polygon(8, 8, 0),
  body: (ctx, materials) => {
    solid(ctx, materials, polygon(8, 8, 0), { color: LIVERY.armour, offset: 101 });
    barrel(ctx, 0, 2, 5, 7);
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, TAU);
    glowStroke(ctx, EMP_BLUE, 1.2, 4);
  },
  exhausts: [],
  lights: [],
  rotors: [],
};
