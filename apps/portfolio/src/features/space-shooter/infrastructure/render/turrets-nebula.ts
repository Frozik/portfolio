import { barrel, ellipse, LIVERY, polygon, solid } from './metal-art';
import { glowDot, PALETTE, TAU } from './neon';
import type { TurretPainter } from './turret-art';

/** The nebula's gun heads. */
export const NEBULA_TURRET_HEADS = {
  'ion-emitter': (ctx, materials) => {
    barrel(ctx, 0, 4, 6, 10);
    solid(ctx, materials, polygon(10, 6, Math.PI / 6), { color: LIVERY.stealth, offset: 30 });
    glowDot(ctx, 0, 0, 5, PALETTE.ion);
  },
  'wave-beacon': (ctx, materials) => {
    solid(ctx, materials, ellipse(0, 0, 9, 9), { color: LIVERY.armour, offset: 31 });
    for (const radius of [5, 8, 11]) {
      ctx.beginPath();
      ctx.arc(0, 4, radius, TAU * 0.15, TAU * 0.35);
      ctx.strokeStyle = 'rgba(159,216,255,0.85)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    glowDot(ctx, 0, -2, 3, '#9fd8ff');
  },
} as const satisfies Record<string, TurretPainter>;
