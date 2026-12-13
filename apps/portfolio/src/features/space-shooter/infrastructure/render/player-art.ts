import { glowStroke, PALETTE, TAU, withAlpha } from './neon';

const SHIELD_RADIUS = 40;
const BLINK_RATE = 40;

export function drawShield(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  remaining: number,
  time: number
): void {
  if (remaining < 0.5 && Math.sin(time * BLINK_RATE) < 0) {
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'lighter';
  const gradient = ctx.createRadialGradient(0, 0, 20, 0, 0, SHIELD_RADIUS);
  gradient.addColorStop(0, withAlpha(PALETTE.player, 0));
  gradient.addColorStop(1, withAlpha(PALETTE.player, 0.35));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, SHIELD_RADIUS, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, SHIELD_RADIUS, 0, TAU);
  glowStroke(ctx, PALETTE.player, 1.4, 12);
  ctx.restore();
}

export function drawBarrierFlash(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  strength: number
): void {
  ctx.save();
  ctx.globalAlpha = strength;
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, TAU);
  glowStroke(ctx, '#7fe9ff', 2.5, 14);
  ctx.restore();
}
