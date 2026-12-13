import { barrel, LIVERY, polygon, solid } from './metal-art';
import { glowDot, glowStroke, TAU } from './neon';
import type { TurretPainter } from './turret-art';

const MAGMA = '#ff7a2a';
const BASALT = '#6a5a52';

/** The lava world's gun heads. */
export const LAVA_TURRET_HEADS = {
  geyser: (ctx, materials) => {
    solid(ctx, materials, polygon(11, 7, 0), { color: BASALT, offset: 38 });
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, TAU);
    glowStroke(ctx, MAGMA, 2, 6);
    glowDot(ctx, 0, 0, 4, MAGMA);
  },
  flamethrower: (ctx, materials) => {
    barrel(ctx, 0, 4, 5, 12);
    solid(ctx, materials, polygon(9, 6, Math.PI / 6), { color: LIVERY.armour, offset: 39 });
    glowDot(ctx, 0, 14, 3, MAGMA);
  },
} as const satisfies Record<string, TurretPainter>;
