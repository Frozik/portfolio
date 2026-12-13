import { barrel, box, LIVERY, polygon, rivets, solid, stripe } from './metal-art';
import { glowDot } from './neon';
import type { TurretPainter } from './turret-art';

const HAZARD_YELLOW = '#b8952f';

/** The mining station's gun heads. */
export const STATION_TURRET_HEADS = {
  'press-gun': (ctx, materials) => {
    barrel(ctx, 0, 6, 7, 14);
    solid(ctx, materials, box(-11, -10, 22, 18, 3), { color: HAZARD_YELLOW, offset: 36 });
    stripe(ctx, box(-11, -10, 22, 18, 3), [-9, -8], [9, 6], 3);
    rivets(ctx, [
      [-8, -7],
      [8, -7],
    ]);
  },
  'arc-coil': (ctx, materials) => {
    solid(ctx, materials, polygon(9, 8, Math.PI / 8), { color: LIVERY.armour, offset: 37 });
    for (const radius of [3, 6]) {
      solid(ctx, materials, polygon(radius, 8, 0), {
        material: 'tread',
        color: '#b87333',
        tile: 6,
      });
    }
    glowDot(ctx, 0, 0, 3, '#a0d8ff');
  },
} as const satisfies Record<string, TurretPainter>;
