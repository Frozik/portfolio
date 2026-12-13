import {
  barrel,
  box,
  canopy,
  ellipse,
  LIVERY,
  mirrored,
  polygon,
  rivets,
  seam,
  solid,
  stripe,
} from '../metal-art';
import { type CraftRig, NAV_GREEN, NAV_RED, ORANGE } from './rig';

const LUNAR_GREY = '#9aa0a6';
const LASER_RED = '#ff4646';
const EMP_BLUE = '#5ab8ff';

/** A lander: a dome on four splayed legs, its laser slung underneath. */
export const lander: CraftRig = {
  extent: 22,
  height: 26,
  silhouette: ellipse(0, 0, 12, 12),
  body: (ctx, materials) => {
    for (const [x, y] of [
      [-12, -10],
      [12, -10],
      [-12, 10],
      [12, 10],
    ] as const) {
      ctx.save();
      ctx.strokeStyle = '#5d636a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.restore();
      solid(ctx, materials, ellipse(x, y, 2.6, 2.6), { color: LIVERY.armour });
    }
    barrel(ctx, 0, 6, 2.6, 10);
    solid(ctx, materials, polygon(10, 8, Math.PI / 8), {
      color: LUNAR_GREY,
      offset: 60,
      light: 1.1,
    });
    canopy(ctx, 0, 0, 4, 4);
  },
  exhausts: [{ x: 0, y: -9, length: -8, width: 3 }],
  lights: [{ x: 0, y: 8, color: LASER_RED, phase: 0 }],
  rotors: [],
};

const bomberWing = mirrored([
  [0, 10],
  [12, 8],
  [28, 2],
  [26, -6],
  [10, -8],
  [4, -14],
  [0, -13],
]);
/** A bomber: a broad wing with an EMP bay open in its belly. */
export const bomber: CraftRig = {
  extent: 30,
  height: 32,
  silhouette: bomberWing,
  body: (ctx, materials) => {
    solid(ctx, materials, bomberWing, { color: LUNAR_GREY, offset: 61 });
    stripe(ctx, bomberWing, [14, -6], [26, -2], 2.2);
    solid(ctx, materials, box(-5, -4, 10, 10, 2), { color: '#1b2430', offset: 62 });
    seam(ctx, [
      [-10, -8],
      [-10, 8],
    ]);
    seam(ctx, [
      [10, -8],
      [10, 8],
    ]);
    canopy(ctx, 0, 6, 2.4, 3);
  },
  exhausts: [
    { x: -8, y: -11, length: -10, width: 2.6 },
    { x: 8, y: -11, length: -10, width: 2.6 },
  ],
  lights: [
    { x: -27, y: -2, color: NAV_RED, phase: 0 },
    { x: 27, y: -2, color: NAV_GREEN, phase: 1 },
    { x: 0, y: 1, color: EMP_BLUE, phase: 0.5 },
  ],
  rotors: [],
};

const hopperHull = polygon(9, 6, Math.PI / 6);
/** A hopper: a compact pod on sprung legs that lunges at the player. */
export const hopper: CraftRig = {
  extent: 16,
  height: 18,
  silhouette: hopperHull,
  body: (ctx, materials) => {
    for (const side of [-1, 1]) {
      solid(ctx, materials, box(side * 9 - 1.5, -8, 3, 14, 1), { color: LIVERY.armour });
    }
    barrel(ctx, 0, 5, 2.4, 7);
    solid(ctx, materials, hopperHull, { color: LUNAR_GREY, offset: 63 });
    rivets(ctx, [
      [-4, -3],
      [4, -3],
    ]);
  },
  exhausts: [{ x: 0, y: -8, length: -10, width: 3 }],
  lights: [{ x: 0, y: 0, color: ORANGE, phase: 0 }],
  rotors: [],
};
