import {
  LIVERY,
  type Materials,
  type Path,
  polygon,
  rivets,
  seam,
  solid,
  stripe,
} from './metal-art';
import { glowStroke, PALETTE, TAU, withAlpha } from './neon';

/** Turns per second of the Hive core's two hexagons; the renderer spins the baked layers. */
export const HIVE_SPIN = { shell: 0.2, ring: -0.15 } as const;

const HIVE_SHELL = polygon(40, 6);
const HIVE_RING = (ctx: CanvasRenderingContext2D): void => {
  polygon(28, 6)(ctx);
  polygon(20, 6)(ctx);
};
const SENTINEL_HULL = polygon(22, 8, Math.PI / 8);

/** The Hive core's outer armour, a hexagon of plates around an open middle. */
export function paintHiveShell(ctx: CanvasRenderingContext2D, materials: Materials): void {
  const plates = (plateCtx: CanvasRenderingContext2D): void => {
    HIVE_SHELL(plateCtx);
    polygon(30, 6)(plateCtx);
  };
  ctx.save();
  plates(ctx);
  ctx.clip('evenodd');
  solid(ctx, materials, HIVE_SHELL, { color: LIVERY.armour, tile: 60, offset: 30 });
  ctx.restore();
  for (let index = 0; index < 6; index++) {
    const angle = (index / 6) * TAU;
    seam(ctx, [
      [Math.cos(angle) * 30, Math.sin(angle) * 30],
      [Math.cos(angle) * 40, Math.sin(angle) * 40],
    ]);
  }
  rivets(
    ctx,
    Array.from({ length: 12 }, (_, index): readonly [number, number] => {
      const angle = (index / 12) * TAU + TAU / 24;
      return [Math.cos(angle) * 35, Math.sin(angle) * 35];
    })
  );
  stripe(ctx, HIVE_SHELL, [30, -6], [38, -6], 3);
}

/** The Hive core's inner steel frame, turning the other way. */
export function paintHiveRing(ctx: CanvasRenderingContext2D, materials: Materials): void {
  ctx.save();
  HIVE_RING(ctx);
  ctx.clip('evenodd');
  solid(ctx, materials, polygon(28, 6), { material: 'tread', color: LIVERY.steel, tile: 30 });
  ctx.restore();
}

/** The pulsing reactor in the middle of the Hive core. */
export const hiveGlowRadius = (time: number): number => 16 + 4 * Math.sin(time * 3);

export function paintSentinelHull(ctx: CanvasRenderingContext2D, materials: Materials): void {
  solid(ctx, materials, SENTINEL_HULL, { color: LIVERY.armour, offset: 31 });
  solid(ctx, materials, polygon(12, 8, Math.PI / 8), {
    material: 'tread',
    color: LIVERY.steel,
    tile: 20,
  });
  for (let index = 0; index < 8; index++) {
    const angle = (index / 8) * TAU;
    seam(ctx, [
      [Math.cos(angle) * 12, Math.sin(angle) * 12],
      [Math.cos(angle) * 21, Math.sin(angle) * 21],
    ]);
  }
  stripe(ctx, SENTINEL_HULL, [-20, 0], [20, 0], 2.4);
}

/** The ring that says the Sentinel's core cannot be hurt while its wings live. */
export function paintSentinelShield(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, TAU);
  glowStroke(ctx, withAlpha(PALETTE.ion, 0.8), 2, 12);
}

export const sentinelGlowRadius = (time: number): number => 12 + 3 * Math.sin(time * 4);

/** A boss's shield hugging one hull section: its outline glowing violet over a faint film. */
export function paintHullShield(silhouette: Path) {
  return (ctx: CanvasRenderingContext2D): void => {
    silhouette(ctx);
    ctx.fillStyle = withAlpha(PALETTE.ion, 0.18);
    ctx.fill();
    glowStroke(ctx, withAlpha(PALETTE.ion, 0.9), 2.4, 8);
  };
}
