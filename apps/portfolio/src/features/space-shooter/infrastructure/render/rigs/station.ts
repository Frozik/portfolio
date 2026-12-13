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

const HAZARD_YELLOW = '#b8952f';
const TORCH = '#ffb060';
const REPAIR_GREEN = '#7dff9a';

const haulerCab = box(-12, 6, 24, 14, 3);
/** A cargo hauler: a cab towing a frame of containers. */
export const hauler: CraftRig = {
  extent: 30,
  height: 28,
  silhouette: box(-14, -24, 28, 44, 3),
  body: (ctx, materials) => {
    for (const y of [-22, -8]) {
      solid(ctx, materials, box(-13, y, 26, 12, 1), {
        color: y < -10 ? '#7a4a35' : '#3f5a6a',
        offset: 80 + y,
      });
      seam(ctx, [
        [-13, y + 6],
        [13, y + 6],
      ]);
    }
    solid(ctx, materials, haulerCab, { color: HAZARD_YELLOW, offset: 81 });
    stripe(ctx, haulerCab, [-10, 10], [10, 16], 2.4);
    canopy(ctx, 0, 15, 4, 2.4);
  },
  exhausts: [
    { x: -9, y: -24, length: -10, width: 3 },
    { x: 9, y: -24, length: -10, width: 3 },
  ],
  lights: [
    { x: -12, y: 18, color: NAV_RED, phase: 0 },
    { x: 12, y: 18, color: NAV_GREEN, phase: 1 },
  ],
  rotors: [],
};

const welderHull = mirrored([
  [0, 10],
  [8, 4],
  [9, -6],
  [3, -10],
  [0, -9],
]);
/** A welder: a small tug with a cutting torch on a jointed arm. */
export const welder: CraftRig = {
  extent: 16,
  height: 20,
  silhouette: welderHull,
  body: (ctx, materials) => {
    barrel(ctx, 4, 6, 2, 9);
    solid(ctx, materials, welderHull, { color: HAZARD_YELLOW, offset: 82 });
    rivets(ctx, [
      [-4, -4],
      [4, -4],
    ]);
  },
  exhausts: [{ x: 0, y: -9, length: -7, width: 2.4 }],
  lights: [{ x: 4, y: 14, color: TORCH, phase: 0 }],
  rotors: [],
};

/** A repair drone: a white frame round a green repair beacon, glowing as it mends. */
export const medic: CraftRig = {
  extent: 16,
  height: 22,
  silhouette: ellipse(0, 0, 10, 10),
  body: (ctx, materials) => {
    solid(ctx, materials, ellipse(0, 0, 10, 10), { color: '#d8dde2', offset: 83, light: 1.1 });
    solid(ctx, materials, box(-2, -7, 4, 14, 1), { color: '#3a8a4a' });
    solid(ctx, materials, box(-7, -2, 14, 4, 1), { color: '#3a8a4a' });
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: REPAIR_GREEN, phase: 0 }],
  rotors: [
    { x: -9, y: -9, radius: 4, blades: 2, speed: 40 },
    { x: 9, y: -9, radius: 4, blades: 2, speed: -40 },
  ],
  aura: REPAIR_GREEN,
};

const foremanHull = polygon(20, 6, Math.PI / 6);
/** The Foreman: a heavy hexagonal rig with a control cab. */
export const foremanCore: CraftRig = {
  extent: 28,
  height: 56,
  silhouette: foremanHull,
  body: (ctx, materials) => {
    solid(ctx, materials, foremanHull, { color: HAZARD_YELLOW, offset: 107 });
    stripe(ctx, foremanHull, [-18, 0], [18, 0], 3);
    solid(ctx, materials, box(-7, -8, 14, 12, 2), { color: LIVERY.armour, offset: 108 });
    canopy(ctx, 0, -2, 5, 3);
  },
  exhausts: [
    { x: -8, y: -18, length: -14, width: 3.5 },
    { x: 8, y: -18, length: -14, width: 3.5 },
  ],
  lights: [{ x: 0, y: 12, color: ORANGE, phase: 0 }],
  rotors: [],
};

/** A drill arm the Foreman swings out. */
export const drillArm: CraftRig = {
  extent: 14,
  height: 56,
  silhouette: box(-5, -8, 10, 18, 2),
  body: (ctx, materials) => {
    solid(ctx, materials, box(-5, -8, 10, 14, 2), { color: LIVERY.armour, offset: 109 });
    solid(
      ctx,
      materials,
      mirrored([
        [0, 14],
        [5, 4],
        [0, 3],
      ]),
      { material: 'tread', color: '#a09080', tile: 10 }
    );
  },
  exhausts: [],
  lights: [],
  rotors: [{ x: 0, y: 8, radius: 5, blades: 3, speed: 18 }],
};

const harvesterHull = box(-30, -26, 60, 46, 6);
/** The Harvester: a broad mining machine, its intake gaping at the front. */
export const harvesterCore: CraftRig = {
  extent: 40,
  height: 60,
  silhouette: harvesterHull,
  body: (ctx, materials) => {
    solid(ctx, materials, harvesterHull, { color: HAZARD_YELLOW, offset: 110 });
    stripe(ctx, harvesterHull, [-28, 14], [28, 14], 4);
    solid(ctx, materials, box(-16, 8, 32, 10, 2), { color: '#1b1e22', offset: 111 });
    for (const x of [-20, -6, 6, 20]) {
      seam(ctx, [
        [x, -24],
        [x, 4],
      ]);
    }
    rivets(ctx, [
      [-26, -22],
      [26, -22],
      [-26, 4],
      [26, 4],
    ]);
  },
  exhausts: [
    { x: -18, y: -26, length: -16, width: 4.5 },
    { x: 18, y: -26, length: -16, width: 4.5 },
  ],
  lights: [
    { x: -28, y: -10, color: NAV_RED, phase: 0 },
    { x: 28, y: -10, color: NAV_GREEN, phase: 1 },
  ],
  rotors: [],
};

/** A saw arm of the Harvester: a spinning blade that breaks loose to cut on its own. */
export const sawArm: CraftRig = {
  extent: 18,
  height: 56,
  silhouette: ellipse(0, 0, 13, 13),
  body: (ctx, materials) => {
    solid(ctx, materials, ellipse(0, 0, 6, 6), { color: LIVERY.armour, offset: 112 });
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: ORANGE, phase: 0 }],
  rotors: [{ x: 0, y: 0, radius: 13, blades: 4, speed: 22 }],
};
