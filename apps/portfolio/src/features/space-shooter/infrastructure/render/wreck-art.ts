import { createRandom, type Random } from '@frozik/utils/math/random';

import { TAU } from './neon';

/** A burnt blotch on the ground where something blew up: ragged at the edge, darkest inside. */
export function scorch(ctx: CanvasRenderingContext2D, radius: number, seed: number): void {
  const random = createRandom(seed);
  ctx.save();
  ctx.beginPath();
  const points = 14;
  for (let index = 0; index < points; index++) {
    const angle = (index / points) * TAU;
    const reach = radius * (0.7 + random.next() * 0.45);
    const x = Math.cos(angle) * reach;
    const y = Math.sin(angle) * reach;
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.closePath();
  const burn = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.1);
  burn.addColorStop(0, 'rgba(8,6,5,0.85)');
  burn.addColorStop(0.6, 'rgba(20,14,10,0.6)');
  burn.addColorStop(1, 'rgba(20,14,10,0)');
  ctx.fillStyle = burn;
  ctx.fill();
  ctx.restore();
}

/** Twisted bits of metal thrown around a wreck. */
export function debris(
  ctx: CanvasRenderingContext2D,
  radius: number,
  seed: number,
  count: number
): void {
  const random = createRandom(seed + 7);
  ctx.save();
  for (let index = 0; index < count; index++) {
    const angle = random.next() * TAU;
    const reach = radius * (0.3 + random.next() * 0.8);
    ctx.save();
    ctx.translate(Math.cos(angle) * reach, Math.sin(angle) * reach);
    ctx.rotate(random.next() * TAU);
    fragment(ctx, random);
    ctx.restore();
  }
  ctx.restore();
}

function fragment(ctx: CanvasRenderingContext2D, random: Random): void {
  const width = 1.5 + random.next() * 3;
  const height = 1 + random.next() * 2;
  ctx.beginPath();
  ctx.moveTo(-width / 2, -height / 2);
  ctx.lineTo(width / 2, -height / 3);
  ctx.lineTo(width / 3, height / 2);
  ctx.lineTo(-width / 2, height / 3);
  ctx.closePath();
  ctx.fillStyle = random.next() < 0.5 ? '#4a4f55' : '#2a2d31';
  ctx.fill();
  ctx.strokeStyle = 'rgba(200,205,210,0.35)';
  ctx.lineWidth = 0.4;
  ctx.stroke();
}

/** A hole torn through a plate, its rim jagged. */
export function tornHole(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  seed: number
): void {
  const random = createRandom(seed + 13);
  ctx.save();
  ctx.beginPath();
  const points = 11;
  for (let index = 0; index < points; index++) {
    const angle = (index / points) * TAU;
    const reach = radius * (index % 2 === 0 ? 1 : 0.55 + random.next() * 0.3);
    const px = x + Math.cos(angle) * reach;
    const py = y + Math.sin(angle) * reach;
    if (index === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fillStyle = '#060504';
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,120,90,0.5)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.restore();
}

/** Cracks running across glass or concrete from a point of impact. */
export function cracks(
  ctx: CanvasRenderingContext2D,
  radius: number,
  seed: number,
  count: number
): void {
  const random = createRandom(seed + 29);
  ctx.save();
  ctx.strokeStyle = 'rgba(225,235,245,0.55)';
  ctx.lineWidth = 0.6;
  for (let index = 0; index < count; index++) {
    let angle = random.next() * TAU;
    let x = 0;
    let y = 0;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let step = 0; step < 4; step++) {
      angle += (random.next() - 0.5) * 0.9;
      const length = radius * (0.2 + random.next() * 0.2);
      x += Math.cos(angle) * length;
      y += Math.sin(angle) * length;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}
