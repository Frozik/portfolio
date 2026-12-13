import { barrel, ellipse, LIVERY, polygon, solid } from './metal-art';
import { glowDot, glowStroke, PALETTE, TAU } from './neon';
import type { TurretPainter } from './turret-art';

/** The anomaly's gun heads. */
export const VOID_TURRET_HEADS = {
  graviton: (ctx, materials) => {
    solid(ctx, materials, ellipse(0, 0, 11, 11), { color: '#1b1830', offset: 44 });
    for (const radius of [5, 8]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, TAU);
      glowStroke(ctx, PALETTE.ion, 1.2, 4);
    }
    glowDot(ctx, 0, 0, 2.5, '#ffffff');
  },
  prism: (ctx, materials) => {
    barrel(ctx, 0, 4, 2.4, 10);
    solid(ctx, materials, polygon(9, 3, Math.PI / 2), {
      color: LIVERY.steel,
      offset: 45,
      light: 1.3,
    });
    glowDot(ctx, -2, 0, 1.8, '#ff4646');
    glowDot(ctx, 2, 0, 1.8, '#a0d8ff');
    glowDot(ctx, 0, -3, 1.8, '#d6ecff');
  },
} as const satisfies Record<string, TurretPainter>;
