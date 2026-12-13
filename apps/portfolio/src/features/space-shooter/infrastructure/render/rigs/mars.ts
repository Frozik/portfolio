import {
  barrel,
  box,
  canopy,
  LIVERY,
  mirrored,
  mirroredSeam,
  rivets,
  solid,
  stripe,
} from '../metal-art';
import { RUST } from '../turrets-mars';
import { type CraftRig, NAV_GREEN, NAV_RED, ORANGE } from './rig';

const skimmerHull = mirrored([
  [0, 16],
  [8, 10],
  [22, 2],
  [24, -4],
  [10, -6],
  [4, -14],
  [0, -12],
]);
/** A manta-winged skimmer that hugs the dunes. */
export const skimmer: CraftRig = {
  extent: 26,
  height: 16,
  silhouette: skimmerHull,
  body: (ctx, materials) => {
    barrel(ctx, 0, 8, 2.4, 8);
    solid(ctx, materials, skimmerHull, { color: RUST, offset: 40 });
    stripe(ctx, skimmerHull, [12, -4], [22, 0], 2);
    mirroredSeam(ctx, [
      [8, 10],
      [6, -8],
    ]);
    canopy(ctx, 0, 4, 2.4, 4);
  },
  exhausts: [
    { x: -5, y: -12, length: -8, width: 2 },
    { x: 5, y: -12, length: -8, width: 2 },
  ],
  lights: [
    { x: -23, y: -2, color: NAV_RED, phase: 0 },
    { x: 23, y: -2, color: NAV_GREEN, phase: 1 },
  ],
  rotors: [],
};

const rocketeerHull = mirrored([
  [0, 12],
  [10, 10],
  [12, -8],
  [6, -14],
  [0, -13],
]);
/** A squat launcher with a rocket pod on each flank. */
export const rocketeer: CraftRig = {
  extent: 26,
  height: 28,
  silhouette: rocketeerHull,
  body: (ctx, materials) => {
    for (const side of [-1, 1]) {
      solid(ctx, materials, box(side * 13 - 5, -6, 10, 16, 2), {
        color: LIVERY.armour,
        offset: 41 + side,
      });
      barrel(ctx, side * 13, 8, 4, 5);
    }
    solid(ctx, materials, rocketeerHull, { color: RUST, offset: 43 });
    stripe(ctx, rocketeerHull, [0, -10], [0, 8], 2.4);
    rivets(ctx, [
      [-7, -6],
      [7, -6],
      [-7, 6],
      [7, 6],
    ]);
    canopy(ctx, 0, 2, 2.6, 3.4);
  },
  exhausts: [{ x: 0, y: -13, length: -10, width: 3 }],
  lights: [{ x: 0, y: -6, color: ORANGE, phase: 0 }],
  rotors: [],
};

const miteHull = mirrored([
  [0, 10],
  [7, -4],
  [3, -8],
  [0, -6],
]);
/** A dust mite: a small dart that dives in strings. */
export const mite: CraftRig = {
  extent: 12,
  height: 14,
  silhouette: miteHull,
  body: (ctx, materials) => {
    solid(ctx, materials, miteHull, { color: RUST, offset: 44 });
    stripe(ctx, miteHull, [0, -6], [0, 8], 1.4);
  },
  exhausts: [{ x: 0, y: -7, length: -6, width: 1.6 }],
  lights: [],
  rotors: [],
};
