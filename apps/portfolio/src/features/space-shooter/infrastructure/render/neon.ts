export const TAU = Math.PI * 2;

export const PALETTE = {
  player: '#38f0ff',
  playerSoft: '#a8fbff',
  enemy: '#ff3b6b',
  enemyShot: '#ff2e88',
  elite: '#ff9a3c',
  ion: '#b48cff',
  gold: '#ffd24a',
  silver: '#d6e6ff',
  bronze: '#d98a4e',
  heal: '#59ff9c',
  groundLine: '#6d7d88',
} as const;

export function withAlpha(hex: string, alpha: number): string {
  const value = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(value >> 16) & 255},${(value >> 8) & 255},${value & 255},${alpha})`;
}

export function regularPolygon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  sides: number,
  rotation = 0
): void {
  ctx.beginPath();
  for (let index = 0; index < sides; index++) {
    const angle = rotation + (index / sides) * TAU;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (index === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
}

/**
 * The glow is a few wide translucent strokes, not `shadowBlur`: Canvas 2D blurs every shadowed
 * draw call on its own, which cost a dropped frame every few at full-screen size.
 */
const HALO: readonly (readonly [reach: number, strength: number])[] = [
  [1, 0.1],
  [0.5, 0.2],
];

function halo(ctx: CanvasRenderingContext2D, color: string, width: number, blur: number): void {
  if (blur <= 0) {
    return;
  }
  const alpha = ctx.globalAlpha;
  ctx.strokeStyle = color;
  for (const [reach, strength] of HALO) {
    ctx.globalAlpha = alpha * strength;
    ctx.lineWidth = width + blur * reach;
    ctx.stroke();
  }
  ctx.globalAlpha = alpha;
}

/** How far past a stroke of `width` its glow of `blur` reaches, so a picture's box can be tight. */
export const haloReach = (width: number, blur: number): number => (width + blur) / 2 + 1;

export function glowStroke(
  ctx: CanvasRenderingContext2D,
  color: string,
  width: number,
  blur: number
): void {
  halo(ctx, color, width, blur);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

/** Fills the current path with the current fill style inside a halo of `color`. */
export function glowFill(ctx: CanvasRenderingContext2D, color: string, blur: number): void {
  halo(ctx, color, 0, blur);
  ctx.fill();
}

export function glowDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  core = '#ffffff'
): void {
  if (radius <= 0) {
    return;
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, core);
  gradient.addColorStop(0.35, color);
  gradient.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** An engine plume pointing down the screen (a negative length points it up). */
export function flame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  width: number,
  time: number,
  color: string
): void {
  const reach = length * (0.88 + 0.12 * Math.sin(time * 30 + x * 3));
  const gradient = ctx.createLinearGradient(x, y, x, y + reach);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.3, color);
  gradient.addColorStop(1, withAlpha(color, 0));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(x - width, y);
  ctx.quadraticCurveTo(x, y + reach * 1.15, x + width, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
