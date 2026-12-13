import { barrel, box, LIVERY, mirrored, polygon, rivets, solid, stripe } from './metal-art';
import { glowDot } from './neon';
import type { TurretPainter } from './turret-art';

/** Mars's rusty livery. */
export const RUST = '#7a4a35';

const RAIL_HEAD = mirrored([
  [0, -10],
  [7, -8],
  [8, 6],
  [3, 10],
  [0, 10],
]);

/** Mars's gun heads. */
export const MARS_TURRET_HEADS = {
  mortar: (ctx, materials) => {
    barrel(ctx, 0, 2, 7, 10);
    solid(ctx, materials, polygon(10, 8, Math.PI / 8), { color: RUST, offset: 26 });
    solid(ctx, materials, polygon(5, 8, Math.PI / 8), { color: LIVERY.armour, offset: 27 });
    rivets(ctx, [
      [-7, -5],
      [7, -5],
      [-7, 5],
      [7, 5],
    ]);
  },
  rail: (ctx, materials) => {
    barrel(ctx, -2.5, 6, 2, 22);
    barrel(ctx, 2.5, 6, 2, 22);
    solid(ctx, materials, box(-4, 26, 8, 3, 1), {
      material: 'tread',
      color: LIVERY.steel,
      tile: 10,
    });
    solid(ctx, materials, RAIL_HEAD, { color: RUST, offset: 28 });
    stripe(ctx, RAIL_HEAD, [0, -8], [0, 8], 1.6);
    glowDot(ctx, 0, -2, 2.5, '#d6ecff');
  },
} as const satisfies Record<string, TurretPainter>;
