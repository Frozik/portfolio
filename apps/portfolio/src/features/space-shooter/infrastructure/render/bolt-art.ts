import { glowFill, glowStroke, TAU } from './neon';

/** How far a bolt's streak runs behind its head, in shares of its radius. */
export const BOLT_TAIL = 3.2;

/** An energy bolt pointing down: a hot head and a streak of charge behind it. */
export function paintBolt(color: string, radius: number) {
  return (ctx: CanvasRenderingContext2D): void => {
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, radius);
    ctx.lineTo(0, -radius * BOLT_TAIL);
    glowStroke(ctx, color, radius * 1.4, 8);
    ctx.beginPath();
    ctx.moveTo(0, radius * 0.6);
    ctx.lineTo(0, -radius * 1.6);
    glowStroke(ctx, '#ffffff', radius * 0.6, 0);
  };
}

/** A mortar shell: a dark round with a glowing fuse band. */
export function paintShell(color: string, radius: number) {
  return (ctx: CanvasRenderingContext2D): void => {
    ctx.fillStyle = '#3a2f26';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    glowFill(ctx, color, 6);
    ctx.fillStyle = '#5a4a3a';
    ctx.beginPath();
    ctx.arc(-radius * 0.3, -radius * 0.3, radius * 0.45, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.75, 0, TAU);
    glowStroke(ctx, color, 1.4, 4);
  };
}

/** An EMP charge: a dark sphere ringed with arcing blue coils. */
export function paintEmp(color: string, radius: number) {
  return (ctx: CanvasRenderingContext2D): void => {
    ctx.fillStyle = '#1b2430';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    glowFill(ctx, color, 8);
    for (const share of [0.55, 0.85]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius * share, 0, TAU);
      glowStroke(ctx, color, 1.2, 4);
    }
  };
}
