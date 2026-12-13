import {
  barrel,
  box,
  canopy,
  mirrored,
  mirroredSeam,
  rivets,
  seam,
  solid,
  stripe,
} from '../metal-art';
import { type CraftRig, NAV_GREEN, NAV_RED } from './rig';

const NAVY = '#4a5466';
const HULL_GREY = '#7d8794';

const interceptorHull = mirrored([
  [0, 16],
  [4, 6],
  [14, -6],
  [12, -10],
  [4, -8],
  [2, -14],
  [0, -13],
]);
/** An interceptor: a sharp delta built for the lunge. */
export const interceptor: CraftRig = {
  extent: 18,
  height: 28,
  silhouette: interceptorHull,
  body: (ctx, materials) => {
    solid(ctx, materials, interceptorHull, { color: HULL_GREY, offset: 92 });
    stripe(ctx, interceptorHull, [8, -6], [12, -8], 1.8);
    canopy(ctx, 0, 4, 2, 4);
  },
  exhausts: [{ x: 0, y: -13, length: -10, width: 2.6 }],
  lights: [
    { x: -13, y: -8, color: NAV_RED, phase: 0 },
    { x: 13, y: -8, color: NAV_GREEN, phase: 1 },
  ],
  rotors: [],
};

const frigateHull = mirrored([
  [0, 28],
  [8, 22],
  [12, 4],
  [12, -20],
  [6, -28],
  [0, -28],
]);
/** A frigate: a long gun-deck hull with batteries along both flanks. */
export const frigate: CraftRig = {
  extent: 32,
  height: 32,
  silhouette: frigateHull,
  body: (ctx, materials) => {
    for (const y of [-12, 0, 12]) {
      barrel(ctx, -14, y, 3, 6);
      barrel(ctx, 14, y, 3, 6);
    }
    solid(ctx, materials, frigateHull, { color: NAVY, offset: 93 });
    mirroredSeam(ctx, [
      [8, 22],
      [8, -24],
    ]);
    solid(ctx, materials, box(-5, -12, 10, 12, 2), { color: HULL_GREY, offset: 94 });
    rivets(ctx, [
      [-6, 14],
      [6, 14],
    ]);
  },
  exhausts: [
    { x: -5, y: -28, length: -12, width: 3 },
    { x: 5, y: -28, length: -12, width: 3 },
  ],
  lights: [
    { x: -11, y: -18, color: NAV_RED, phase: 0 },
    { x: 11, y: -18, color: NAV_GREEN, phase: 1 },
  ],
  rotors: [],
};

const cloakerHull = mirrored([
  [0, 14],
  [10, 0],
  [8, -10],
  [0, -8],
]);
/** A cloaker: a flat stealth wedge. */
export const cloaker: CraftRig = {
  extent: 16,
  height: 26,
  silhouette: cloakerHull,
  body: (ctx, materials) => {
    solid(ctx, materials, cloakerHull, { color: '#2b2e33', offset: 95 });
    seam(ctx, [
      [-6, 0],
      [6, 0],
    ]);
  },
  exhausts: [{ x: 0, y: -8, length: -6, width: 2, flame: 'ion' }],
  lights: [],
  rotors: [],
};

/** One of the Twins: a frigate of the boss's pair, its beam linking it to its sister. */
export const twinFrigate: CraftRig = {
  ...frigate,
  height: 56,
};

/** The beam emitter between the Twins. */
export const twinsLink: CraftRig = {
  extent: 12,
  height: 56,
  silhouette: box(-6, -6, 12, 12, 3),
  body: (ctx, materials) => {
    solid(ctx, materials, box(-6, -6, 12, 12, 3), { color: HULL_GREY, offset: 96 });
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: '#ff4646', phase: 0 }],
  rotors: [],
};

const flagshipHull = mirrored([
  [0, 40],
  [12, 34],
  [22, 10],
  [26, -24],
  [16, -40],
  [0, -42],
]);
/** The Flagship: the fleet's biggest hull, its bridge amidships. */
export const flagshipCore: CraftRig = {
  extent: 48,
  height: 60,
  silhouette: flagshipHull,
  body: (ctx, materials) => {
    solid(ctx, materials, flagshipHull, { color: NAVY, offset: 129 });
    for (const y of [-28, -12, 4, 20]) {
      seam(ctx, [
        [-22, y],
        [22, y],
      ]);
    }
    stripe(ctx, flagshipHull, [0, -38], [0, 36], 3.4);
    solid(ctx, materials, box(-8, -8, 16, 16, 3), { color: HULL_GREY, offset: 130 });
    canopy(ctx, 0, 0, 5, 3);
  },
  exhausts: [
    { x: -12, y: -40, length: -18, width: 5 },
    { x: 0, y: -42, length: -20, width: 5 },
    { x: 12, y: -40, length: -18, width: 5 },
  ],
  lights: [
    { x: -24, y: -20, color: NAV_RED, phase: 0 },
    { x: 24, y: -20, color: NAV_GREEN, phase: 1 },
  ],
  rotors: [],
};
