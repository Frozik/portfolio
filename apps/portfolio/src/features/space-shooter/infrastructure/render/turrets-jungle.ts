import { ellipse, polygon, solid } from './metal-art';
import { glowDot, TAU } from './neon';
import type { TurretPainter } from './turret-art';

const BARK = '#4a3b2a';
const SPORE = '#8dff6a';

/** The jungle's rooted gun heads. */
export const JUNGLE_TURRET_HEADS = {
  'spore-pod': (ctx, materials) => {
    solid(ctx, materials, ellipse(0, 0, 11, 11), { color: '#3f6a3a', offset: 40 });
    for (let index = 0; index < 5; index++) {
      const angle = (index / 5) * TAU;
      glowDot(ctx, Math.cos(angle) * 6, Math.sin(angle) * 6, 2.4, SPORE);
    }
  },
  'thorn-root': (ctx, materials) => {
    for (let index = 0; index < 7; index++) {
      const angle = Math.PI / 2 + (index - 3) * 0.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle) * 14, Math.sin(angle) * 14);
      ctx.strokeStyle = '#c8d8a0';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    solid(ctx, materials, polygon(8, 7, 0), { color: BARK, offset: 41 });
  },
} as const satisfies Record<string, TurretPainter>;
