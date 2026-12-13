import { barrel, box, ellipse, LIVERY, polygon, rivets, solid } from './metal-art';
import { glowDot, glowStroke, TAU } from './neon';
import type { TurretPainter } from './turret-art';

const LASER_RED = '#ff4646';
const EMP_BLUE = '#5ab8ff';

/** The moon's gun heads. */
export const MOON_TURRET_HEADS = {
  'laser-dome': (ctx, materials) => {
    solid(ctx, materials, ellipse(0, 0, 11, 11), { color: '#9aa0a6', offset: 32, light: 1.1 });
    barrel(ctx, 0, 6, 3, 10);
    glowDot(ctx, 0, 0, 4, LASER_RED);
  },
  'emp-mortar': (ctx, materials) => {
    solid(ctx, materials, polygon(10, 6, 0), { color: LIVERY.armour, offset: 33 });
    barrel(ctx, 0, 2, 6, 9);
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, TAU);
    glowStroke(ctx, EMP_BLUE, 1.2, 4);
    rivets(ctx, [
      [-6, -6],
      [6, -6],
    ]);
    solid(ctx, materials, box(-2, -9, 4, 3, 1), {
      material: 'tread',
      color: LIVERY.steel,
      tile: 8,
    });
  },
} as const satisfies Record<string, TurretPainter>;
