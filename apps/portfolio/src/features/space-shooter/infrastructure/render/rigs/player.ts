import {
  barrel,
  canopy,
  type Materials,
  mirrored,
  mirroredSeam,
  PLAYER_LIVERY,
  rivets,
  solid,
  stripe,
} from '../metal-art';
import { type CraftRig, NAV_GREEN, NAV_RED } from './rig';

const WINGS = mirrored([
  [0, -24],
  [4, -13],
  [5.6, -1.6],
  [15.2, 8],
  [16.8, 15.2],
  [6.4, 12],
  [4.8, 16.8],
  [0, 14.4],
]);
const SPINE = mirrored([
  [0, -24],
  [3, -14],
  [3.6, 10],
  [2.4, 15],
  [0, 14],
]);

/** Iskra, the starting ship: light alloy wings, a dark spine, one engine, nose up. */
export const iskra: CraftRig = {
  extent: 26,
  height: 44,
  silhouette: WINGS,
  body: (ctx: CanvasRenderingContext2D, materials: Materials) => {
    barrel(ctx, 0, 12, 4.4, 4.4);
    solid(ctx, materials, WINGS, { color: PLAYER_LIVERY.hull, offset: 40 });
    stripe(ctx, WINGS, [7, 2], [15, 11], 2.2, PLAYER_LIVERY.stripe);
    solid(ctx, materials, SPINE, { color: PLAYER_LIVERY.spine, offset: 41 });
    mirroredSeam(ctx, [
      [5.6, -1.6],
      [12, 10.4],
    ]);
    mirroredSeam(ctx, [
      [1.6, 1.6],
      [3.2, 12],
    ]);
    rivets(ctx, [
      [-9, 5],
      [9, 5],
      [-12, 9],
      [12, 9],
    ]);
    canopy(ctx, 0, -9.6, 2.4, 5.6);
  },
  exhausts: [{ x: 0, y: 16, length: 13, width: 3.4, flame: 'cold' }],
  lights: [
    { x: -16.4, y: 15, color: NAV_RED, phase: 0 },
    { x: 16.4, y: 15, color: NAV_GREEN, phase: 0.5 },
  ],
  rotors: [],
};
