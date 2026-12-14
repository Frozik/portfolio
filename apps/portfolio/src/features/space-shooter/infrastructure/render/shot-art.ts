import { NEEDLE_LENGTH, NEEDLE_WIDTH } from '../../domain/content/projectile-body';
import type { PlayerShot } from '../../domain/sim/world';
import { glowFill, glowStroke, PALETTE, regularPolygon, TAU } from './neon';

export const ENEMY_SHOT_TINT = {
  enemy: PALETTE.enemyShot,
  ion: PALETTE.ion,
  elite: PALETTE.elite,
  amber: '#ffb347',
  blue: '#5ab8ff',
  red: '#ff4646',
  frost: '#bff4ff',
  green: '#8dff6a',
  violet: '#9b6bff',
} as const;

export const PLAYER_SHOT_TINT: Readonly<Record<PlayerShot['kind'], string>> = {
  impulse: PALETTE.player,
  fan: '#d4ff5a',
  plasma: '#7dff9a',
  vortex: '#c77dff',
  beam: '#8fb8ff',
  rear: '#7fe9ff',
  missile: '#8cdcff',
  ring: '#a8fbff',
};

export const SHOT_GLOW = 10;
export const CAPSULE_GLOW = 8;
export const MINE_RADIUS = 6;
export const MINE_GLOW = 6;
/** How far a beam's glow reaches past its core width on each side. */
export const BEAM_GLOW = 18;

/** Turns a picture drawn pointing down (+y) so that it points along (dx, dy). */
export const heading = (dx: number, dy: number): number => -Math.atan2(dx, dy);

/** A player's bolt pointing down, its head at the origin and its tail `length` behind. */
export function paintCapsule(color: string, length: number, width: number) {
  return (ctx: CanvasRenderingContext2D): void => {
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -length);
    glowStroke(ctx, color, width, CAPSULE_GLOW);
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -length * 0.6);
    glowStroke(ctx, '#ffffff', width * 0.35, 0);
  };
}

export function paintOrb(color: string, radius: number) {
  return (ctx: CanvasRenderingContext2D): void => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    glowFill(ctx, color, SHOT_GLOW);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.55, 0, TAU);
    ctx.fill();
  };
}

export function paintNeedle(color: string) {
  return (ctx: CanvasRenderingContext2D): void => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, NEEDLE_WIDTH, NEEDLE_LENGTH, 0, 0, TAU);
    glowFill(ctx, color, SHOT_GLOW);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 1.4, 6, 0, 0, TAU);
    ctx.fill();
  };
}

export function paintMine(ctx: CanvasRenderingContext2D): void {
  regularPolygon(ctx, 0, 0, MINE_RADIUS, 8);
  ctx.fillStyle = 'rgba(40,6,16,0.95)';
  ctx.fill();
  glowStroke(ctx, PALETTE.enemy, 1.2, MINE_GLOW);
}

export function paintRocket(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#ffe6d0';
  ctx.fillRect(-1.8, -5, 3.6, 11);
}

/**
 * A slice of a vertical beam of core `width`, longer than the canvas it is painted on, so the
 * slice is even from top to bottom and can be stretched to any length.
 */
export function paintBeamSlice(color: string, width: number) {
  return (ctx: CanvasRenderingContext2D): void => {
    const strokes: readonly (readonly [
      alpha: number,
      lineWidth: number,
      blur: number,
      tint: string,
    ])[] = [
      [0.35, width * 2.2, BEAM_GLOW, color],
      [0.85, width, 10, color],
      [0.85, Math.max(1, width * 0.35), 0, '#ffffff'],
    ];
    ctx.globalCompositeOperation = 'lighter';
    for (const [alpha, lineWidth, blur, tint] of strokes) {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(0, -1000);
      ctx.lineTo(0, 1000);
      glowStroke(ctx, tint, lineWidth, blur);
    }
  };
}

/** A slice of the quiet warning line that comes before an enemy beam. */
export function paintWarningSlice(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(0, -1000);
  ctx.lineTo(0, 1000);
  glowStroke(ctx, PALETTE.enemyShot, 1, 4);
}

/** The lobes of an energy clot, as offsets and radii in shares of its radius. */
const CLOT_LOBES: readonly (readonly [number, number, number])[] = [
  [0, 0, 1],
  [0.55, -0.35, 0.6],
  [-0.5, -0.4, 0.55],
  [-0.1, 0.6, 0.55],
];

/** A lumpy blob of charge with a white-hot heart; the renderer spins it. */
export function paintClot(color: string, radius: number) {
  return (ctx: CanvasRenderingContext2D): void => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [x, y, share] of CLOT_LOBES) {
      ctx.moveTo(x * radius + share * radius, y * radius);
      ctx.arc(x * radius, y * radius, share * radius, 0, TAU);
    }
    glowFill(ctx, color, SHOT_GLOW);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0.1 * radius, -0.1 * radius, radius * 0.45, 0, TAU);
    ctx.fill();
  };
}

/** An amber shard, nose along +y: a long diamond with a bright facet. */
export function paintShard(color: string, radius: number) {
  return (ctx: CanvasRenderingContext2D): void => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, radius * 1.6);
    ctx.lineTo(radius * 0.7, 0);
    ctx.lineTo(0, -radius * 1.1);
    ctx.lineTo(-radius * 0.7, 0);
    ctx.closePath();
    glowFill(ctx, color, SHOT_GLOW);
    ctx.fillStyle = '#fff4d6';
    ctx.beginPath();
    ctx.moveTo(0, radius * 1.2);
    ctx.lineTo(radius * 0.3, 0);
    ctx.lineTo(0, -radius * 0.5);
    ctx.closePath();
    ctx.fill();
  };
}
