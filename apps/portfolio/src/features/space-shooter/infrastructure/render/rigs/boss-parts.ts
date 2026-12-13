import { barrel, ellipse, LIVERY, mirrored, rivets, solid, stripe } from '../metal-art';
import { type CraftRig, NAV_RED, ORANGE } from './rig';

const podShell = ellipse(0, 0, 10, 10);
export const pod: CraftRig = {
  extent: 16,
  height: 40,
  silhouette: podShell,
  body: (ctx, materials) => {
    solid(ctx, materials, podShell, { material: 'tread', color: LIVERY.steel, tile: 18 });
    solid(ctx, materials, ellipse(0, 0, 7, 7), { color: LIVERY.armour, offset: 15 });
    barrel(ctx, 0, 5, 2.4, 6);
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: ORANGE, phase: 0 }],
  rotors: [],
};

const wingHull = mirrored([
  [0, 10],
  [6, 12],
  [16, 6],
  [14, -8],
  [0, -10],
]);
export const wing: CraftRig = {
  extent: 22,
  height: 40,
  silhouette: wingHull,
  body: (ctx, materials) => {
    barrel(ctx, 0, 8, 3, 9);
    solid(ctx, materials, wingHull, { color: LIVERY.armour, offset: 16 });
    stripe(ctx, wingHull, [10, -8], [10, 8], 2);
    rivets(ctx, [
      [-10, 0],
      [10, 0],
    ]);
  },
  exhausts: [{ x: 0, y: -10, length: -8, width: 2.4 }],
  lights: [{ x: 0, y: 0, color: NAV_RED, phase: 0 }],
  rotors: [],
};
