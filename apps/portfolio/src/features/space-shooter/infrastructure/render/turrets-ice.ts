import { barrel, box, LIVERY, polygon, solid } from './metal-art';
import { glowDot, TAU } from './neon';
import type { TurretPainter } from './turret-art';

const FROST = '#bff4ff';
const ICE_STEEL = '#b8c6d0';

/** The ice moon's gun heads. */
export const ICE_TURRET_HEADS = {
  'cryo-cannon': (ctx, materials) => {
    barrel(ctx, -3, 6, 3, 13);
    barrel(ctx, 3, 6, 3, 13);
    solid(ctx, materials, box(-9, -9, 18, 16, 4), { color: ICE_STEEL, offset: 34 });
    glowDot(ctx, 0, -2, 3.5, FROST);
  },
  shrapnel: (ctx, materials) => {
    for (let index = 0; index < 6; index++) {
      ctx.save();
      ctx.rotate((index * TAU) / 6);
      barrel(ctx, 0, 4, 2, 7);
      ctx.restore();
    }
    solid(ctx, materials, polygon(7, 6, 0), { color: LIVERY.armour, offset: 35 });
    glowDot(ctx, 0, 0, 2.5, FROST);
  },
} as const satisfies Record<string, TurretPainter>;
