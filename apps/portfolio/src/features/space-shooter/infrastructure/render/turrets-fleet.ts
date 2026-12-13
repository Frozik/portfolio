import { barrel, box, LIVERY, polygon, rivets, solid, stripe } from './metal-art';
import { glowDot } from './neon';
import type { TurretPainter } from './turret-art';

const NAVY = '#4a5466';

/** The fleet's gun heads. */
export const FLEET_TURRET_HEADS = {
  battery: (ctx, materials) => {
    for (const x of [-6, -2, 2, 6]) {
      barrel(ctx, x, 6, 2.2, 14);
    }
    solid(ctx, materials, box(-12, -10, 24, 18, 3), { color: NAVY, offset: 42 });
    stripe(ctx, box(-12, -10, 24, 18, 3), [-10, -6], [10, -6], 2);
    rivets(ctx, [
      [-9, 4],
      [9, 4],
    ]);
  },
  'flak-laser': (ctx, materials) => {
    solid(ctx, materials, polygon(10, 8, Math.PI / 8), { color: LIVERY.armour, offset: 43 });
    barrel(ctx, 0, 4, 2.6, 12);
    glowDot(ctx, 0, 0, 3.5, '#ff4646');
  },
} as const satisfies Record<string, TurretPainter>;
