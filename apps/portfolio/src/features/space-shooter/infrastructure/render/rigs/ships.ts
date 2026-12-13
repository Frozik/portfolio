import {
  barrel,
  box,
  canopy,
  ellipse,
  hazard,
  LIVERY,
  mirrored,
  mirroredSeam,
  type Path,
  polygon,
  rivets,
  solid,
  stripe,
} from '../metal-art';
import { type CraftRig, ION, NAV_GREEN, NAV_RED, ORANGE } from './rig';

const droneBody = ellipse(0, 0, 6, 6);
export const drone: CraftRig = {
  extent: 16,
  height: 18,
  silhouette: ctx => {
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
  },
  body: (ctx, materials) => {
    for (const [x, y] of [
      [-7, -7],
      [7, -7],
      [-7, 7],
      [7, 7],
    ] as const) {
      solid(ctx, materials, box(Math.min(x, 0) - 1, Math.min(y, 0) - 1, Math.abs(x) + 2, 2.4, 1), {
        color: LIVERY.armour,
      });
      solid(ctx, materials, ellipse(x, y, 4.6, 4.6), {
        material: 'tread',
        color: LIVERY.steel,
        tile: 14,
      });
    }
    solid(ctx, materials, droneBody, { offset: 1 });
    stripe(ctx, droneBody, [-6, 0], [6, 0], 1.6);
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: NAV_RED, phase: 0 }],
  rotors: [
    { x: -7, y: -7, radius: 4.2, blades: 2, speed: 46 },
    { x: 7, y: -7, radius: 4.2, blades: 2, speed: -46 },
    { x: -7, y: 7, radius: 4.2, blades: 2, speed: -46 },
    { x: 7, y: 7, radius: 4.2, blades: 2, speed: 46 },
  ],
};

const gunnerHull = polygon(12, 6, Math.PI / 6);
export const gunner: CraftRig = {
  extent: 22,
  height: 26,
  silhouette: gunnerHull,
  body: (ctx, materials) => {
    barrel(ctx, 0, 6, 3.2, 12);
    solid(ctx, materials, gunnerHull, { offset: 2 });
    solid(ctx, materials, polygon(7, 6, Math.PI / 6), { color: LIVERY.armour, offset: 3 });
    stripe(ctx, gunnerHull, [8, -10], [8, 10], 2);
    rivets(ctx, [
      [-9, -3],
      [9, -3],
      [-9, 3],
      [9, 3],
    ]);
    canopy(ctx, 0, 2, 2.6, 3);
  },
  exhausts: [
    { x: -4, y: -11, length: -9, width: 2.2 },
    { x: 4, y: -11, length: -9, width: 2.2 },
  ],
  lights: [{ x: 0, y: -8, color: NAV_RED, phase: 1 }],
  rotors: [],
};

const fannerHull = mirrored([
  [0, -8],
  [10, -9],
  [24, -3],
  [22, 3],
  [10, 6],
  [3, 12],
  [0, 10],
]);
export const fanner: CraftRig = {
  extent: 28,
  height: 30,
  silhouette: fannerHull,
  body: (ctx, materials) => {
    for (let index = -2; index <= 2; index++) {
      barrel(ctx, index * 5.5, 4 + (2 - Math.abs(index)) * 1.2, 1.8, 5);
    }
    solid(ctx, materials, fannerHull, { offset: 4 });
    stripe(ctx, fannerHull, [12, -8], [22, -2], 2.2);
    mirroredSeam(ctx, [
      [10, -9],
      [10, 6],
    ]);
    rivets(ctx, [
      [-16, -4],
      [16, -4],
      [-6, 0],
      [6, 0],
    ]);
    canopy(ctx, 0, 4, 2.4, 3.6);
  },
  exhausts: [
    { x: -14, y: -6, length: -9, width: 2.5 },
    { x: 14, y: -6, length: -9, width: 2.5 },
  ],
  lights: [
    { x: -23, y: 0, color: NAV_RED, phase: 0 },
    { x: 23, y: 0, color: NAV_GREEN, phase: 1.5 },
  ],
  rotors: [],
};

const diverHull = mirrored([
  [0, 22],
  [5, 6],
  [13, -10],
  [6, -7],
  [3, -14],
  [0, -12],
]);
export const diver: CraftRig = {
  extent: 26,
  height: 34,
  silhouette: diverHull,
  body: (ctx, materials) => {
    solid(ctx, materials, diverHull, { offset: 5 });
    stripe(ctx, diverHull, [6, -6], [12, -10], 2);
    mirroredSeam(ctx, [
      [3, 8],
      [3, -12],
    ]);
    canopy(ctx, 0, 8, 2.4, 5);
  },
  exhausts: [{ x: 0, y: -12, length: -14, width: 3 }],
  lights: [
    { x: -12, y: -9, color: NAV_RED, phase: 0 },
    { x: 12, y: -9, color: NAV_RED, phase: 1.5 },
  ],
  rotors: [],
};

const shadowHull = mirrored([
  [0, 16],
  [4, 6],
  [14, 2],
  [16, -6],
  [6, -4],
  [3, -12],
  [0, -10],
]);
export const shadow: CraftRig = {
  extent: 22,
  height: 36,
  silhouette: shadowHull,
  body: (ctx, materials) => {
    solid(ctx, materials, shadowHull, { color: LIVERY.stealth, offset: 6, light: 0.7 });
    mirroredSeam(ctx, [
      [4, 6],
      [14, 0],
    ]);
    canopy(ctx, 0, 6, 2, 3.5);
  },
  exhausts: [
    { x: -6, y: -10, length: -10, width: 2, flame: 'ion' },
    { x: 6, y: -10, length: -10, width: 2, flame: 'ion' },
  ],
  lights: [{ x: 0, y: 2, color: ION, phase: 0 }],
  rotors: [],
};

const minerCore = ellipse(0, 0, 10, 10);
export const miner: CraftRig = {
  extent: 24,
  height: 24,
  silhouette: ctx => {
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 10, 0, 0, Math.PI * 2);
  },
  body: (ctx, materials) => {
    solid(ctx, materials, box(-14, -1.5, 28, 3), { color: LIVERY.armour });
    for (const side of [-1, 1]) {
      const pod = ellipse(side * 14, 0, 5.5, 5.5);
      solid(ctx, materials, pod, { color: '#3c3f44', offset: 7 + side });
      hazard(ctx, pod, 2);
    }
    solid(ctx, materials, minerCore, { offset: 8 });
    stripe(ctx, minerCore, [-10, 0], [10, 0], 2.4);
    canopy(ctx, 0, 3, 2.4, 2.4);
  },
  exhausts: [{ x: 0, y: -10, length: -10, width: 2.6 }],
  lights: [
    { x: -14, y: 0, color: ORANGE, phase: 0 },
    { x: 14, y: 0, color: ORANGE, phase: Math.PI },
  ],
  rotors: [],
};

const armadilloHull = mirrored([
  [0, 24],
  [14, 20],
  [22, 8],
  [24, -8],
  [16, -20],
  [0, -22],
]);
export const armadillo: CraftRig = {
  extent: 32,
  height: 26,
  silhouette: armadilloHull,
  body: (ctx, materials) => {
    solid(ctx, materials, armadilloHull, { color: LIVERY.armour, offset: 9 });
    for (let index = 0; index < 3; index++) {
      const inner = 13 + index * 4.5;
      const plate: Path = plateCtx => {
        plateCtx.beginPath();
        plateCtx.arc(0, -2, inner + 3, Math.PI * 0.18, Math.PI * 0.82);
        plateCtx.arc(0, -2, inner, Math.PI * 0.82, Math.PI * 0.18, true);
        plateCtx.closePath();
      };
      solid(ctx, materials, plate, { material: 'tread', color: '#9aa0a6', tile: 26, light: 1.2 });
    }
    solid(ctx, materials, box(-6, -12, 12, 10, 3), { color: LIVERY.stripe, tile: 40 });
    rivets(ctx, [
      [-18, -6],
      [18, -6],
      [-14, -14],
      [14, -14],
      [-20, 4],
      [20, 4],
    ]);
  },
  exhausts: [
    { x: -8, y: -20, length: -12, width: 3.5 },
    { x: 8, y: -20, length: -12, width: 3.5 },
  ],
  lights: [{ x: 0, y: -18, color: NAV_RED, phase: 0 }],
  rotors: [],
};

const carrierHull = mirrored([
  [0, -12],
  [11, -5],
  [13, 6],
  [0, 13],
]);
export const carrier: CraftRig = {
  extent: 22,
  height: 24,
  silhouette: carrierHull,
  body: (ctx, materials) => {
    solid(ctx, materials, carrierHull, { offset: 10 });
    solid(ctx, materials, box(-6, -4, 12, 9, 1.5), {
      material: 'tread',
      color: '#c9a04a',
      tile: 16,
    });
    hazard(ctx, box(-6, -4, 12, 2.4), 1.4);
    canopy(ctx, 0, 9, 2.4, 2.4);
  },
  exhausts: [{ x: 0, y: -11, length: -10, width: 2.6 }],
  lights: [
    { x: -12, y: 2, color: NAV_RED, phase: 0 },
    { x: 12, y: 2, color: NAV_GREEN, phase: 1 },
  ],
  rotors: [],
  aura: '#ffd24a',
};
