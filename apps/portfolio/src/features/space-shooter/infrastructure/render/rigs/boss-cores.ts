import {
  barrel,
  box,
  canopy,
  ellipse,
  LIVERY,
  mirrored,
  missile,
  mirroredSeam,
  rivets,
  solid,
  stripe,
} from '../metal-art';
import { type CraftRig, ION, NAV_RED, ORANGE } from './rig';

/** The Chameleon's desert livery, so it reads apart from the grey fleet. */
const SAND = '#6b5a40';

const ramWedge = mirrored([
  [0, 34],
  [10, 22],
  [10, -34],
  [0, -32],
]);
export const ram: CraftRig = {
  extent: 36,
  height: 50,
  silhouette: ramWedge,
  body: (ctx, materials) => {
    solid(ctx, materials, ramWedge, { color: LIVERY.armour, offset: 70 });
    mirroredSeam(ctx, [
      [5, 26],
      [5, -30],
    ]);
    rivets(ctx, [
      [-6, -26],
      [6, -26],
      [-6, 6],
      [6, 6],
    ]);
    for (const side of [-1, 1]) {
      solid(ctx, materials, ellipse(side * 5, -30, 4.5, 4), {
        material: 'tread',
        color: LIVERY.steel,
        tile: 14,
      });
    }
  },
  exhausts: [
    { x: -5, y: -33, length: -16, width: 3.5 },
    { x: 5, y: -33, length: -16, width: 3.5 },
  ],
  lights: [],
  rotors: [],
};

/** One side section of the Ram, drawn for the right; the left one is its mirror image. */
const RAM_SIDE: readonly (readonly [number, number])[] = [
  [-9, 32],
  [7, 2],
  [11, -16],
  [-5, -26],
  [-9, -24],
];
const sidePath =
  (mirror: number) =>
  (ctx: CanvasRenderingContext2D): void => {
    ctx.beginPath();
    RAM_SIDE.forEach(([x, y], index) => {
      if (index === 0) {
        ctx.moveTo(x * mirror, y);
      } else {
        ctx.lineTo(x * mirror, y);
      }
    });
    ctx.closePath();
  };
const ramSide = (mirror: -1 | 1): CraftRig => ({
  extent: 34,
  height: 50,
  silhouette: sidePath(mirror),
  body: (ctx, materials) => {
    solid(ctx, materials, sidePath(mirror), { color: LIVERY.armour, offset: 71 + mirror });
    stripe(ctx, sidePath(mirror), [mirror, -10], [mirror * 7, 2], 3);
    rivets(ctx, [
      [0, -14],
      [mirror * 4, -20],
      [mirror * -4, 10],
    ]);
    solid(ctx, materials, ellipse(0, -22, 5, 4.5), {
      material: 'tread',
      color: LIVERY.steel,
      tile: 14,
    });
  },
  exhausts: [{ x: 0, y: -25, length: -14, width: 4 }],
  lights: [{ x: mirror * 10, y: -15, color: NAV_RED, phase: mirror }],
  rotors: [],
});
export const ramLeft = ramSide(-1);
export const ramRight = ramSide(1);

const launcherBox = box(-7, -9, 14, 18, 2);
export const launcher: CraftRig = {
  extent: 14,
  height: 48,
  silhouette: launcherBox,
  body: (ctx, materials) => {
    solid(ctx, materials, launcherBox, { material: 'tread', color: LIVERY.steel, tile: 16 });
    missile(ctx, -3, -2, 0.8);
    missile(ctx, 3, -2, 0.8);
  },
  exhausts: [],
  lights: [{ x: 0, y: -7, color: ORANGE, phase: 0 }],
  rotors: [],
};

const plateShape = (ctx: CanvasRenderingContext2D): void => {
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.lineTo(14, -3);
  ctx.lineTo(11, -8);
  ctx.lineTo(0, 3);
  ctx.lineTo(-11, -8);
  ctx.lineTo(-14, -3);
  ctx.closePath();
};
export const plate: CraftRig = {
  extent: 16,
  height: 50,
  silhouette: plateShape,
  body: (ctx, materials) => {
    solid(ctx, materials, plateShape, {
      material: 'tread',
      color: '#9aa0a6',
      tile: 22,
      light: 1.2,
    });
  },
  exhausts: [],
  lights: [],
  rotors: [],
};

const hunterHull = mirrored([
  [0, 30],
  [4, 15],
  [18, -6],
  [20, -16],
  [7, -10],
  [3, -26],
  [0, -24],
]);
export const hunter: CraftRig = {
  extent: 30,
  height: 44,
  silhouette: hunterHull,
  body: (ctx, materials) => {
    solid(ctx, materials, hunterHull, { color: LIVERY.stealth, offset: 72, light: 0.8 });
    mirroredSeam(ctx, [
      [4, 15],
      [16, -8],
    ]);
    canopy(ctx, 0, 11, 2.2, 5);
  },
  exhausts: [
    { x: -5, y: -24, length: -12, width: 2.5, flame: 'ion' },
    { x: 5, y: -24, length: -12, width: 2.5, flame: 'ion' },
  ],
  lights: [
    { x: -18, y: -14, color: ION, phase: 0 },
    { x: 18, y: -14, color: ION, phase: 1 },
  ],
  rotors: [],
};

const fighterHull = mirrored([
  [0, 30],
  [6, 16],
  [14, 0],
  [8, -10],
  [5, -24],
  [0, -22],
]);
export const chameleonFighter: CraftRig = {
  extent: 30,
  height: 44,
  silhouette: fighterHull,
  body: (ctx, materials) => {
    solid(ctx, materials, fighterHull, { color: SAND, offset: 74 });
    mirroredSeam(ctx, [
      [6, 16],
      [6, -18],
    ]);
    canopy(ctx, 0, 10, 2.6, 6);
  },
  exhausts: [{ x: 0, y: -22, length: -14, width: 3.5 }],
  lights: [],
  rotors: [],
};

const laserHousing = mirrored([
  [0, 12],
  [4, 9],
  [5, -6],
  [3, -12],
  [0, -13],
]);
/** A laser that slides out of the Chameleon's flank: a long sand housing, the lens glowing red. */
export const chameleonLaser: CraftRig = {
  extent: 14,
  height: 48,
  silhouette: laserHousing,
  body: (ctx, materials) => {
    barrel(ctx, 0, 10, 2.2, 10);
    solid(ctx, materials, laserHousing, { color: SAND, offset: 80 });
    stripe(ctx, laserHousing, [0, -11], [0, 9], 1.6);
    rivets(ctx, [
      [-3, -6],
      [3, -6],
    ]);
  },
  exhausts: [],
  lights: [{ x: 0, y: 20, color: NAV_RED, phase: 0 }],
  rotors: [],
};
