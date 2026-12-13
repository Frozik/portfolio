import { TAU } from './neon';

/** Scanned CC0 materials (Poly Haven) the enemies are built from, lit offline from their normal maps. */
export interface Materials {
  /** Worn military paint, grey; tinted per part. */
  readonly paint: ImageBitmap;
  /** Diamond tread steel plate. */
  readonly tread: ImageBitmap;
  readonly concrete: ImageBitmap;
  /** Cliff rock, for asteroids and pillars. */
  readonly stone: ImageBitmap;
}

type Material = keyof Materials;
export type Path = (ctx: CanvasRenderingContext2D) => void;
export type Point = readonly [number, number];

/** The enemy faction's livery: gunmetal hulls, darker armour, crimson stripes. */
export const LIVERY = {
  hull: '#6b7079',
  armour: '#2b2e33',
  stripe: '#9c2232',
  steel: '#8f949a',
  stealth: '#3a3448',
} as const;

/** The player's livery: light alloy, a darker spine, cyan stripes — friendly at a glance. */
export const PLAYER_LIVERY = {
  hull: '#c9d2da',
  spine: '#5d6a76',
  stripe: '#1fb3c9',
} as const;

const PAINT_BOX = 400;

export function mirrored(half: readonly Point[]): Path {
  return ctx => {
    ctx.beginPath();
    ctx.moveTo(half[0][0], half[0][1]);
    for (const [x, y] of half) {
      ctx.lineTo(x, y);
    }
    for (let index = half.length - 1; index >= 0; index--) {
      ctx.lineTo(-half[index][0], half[index][1]);
    }
    ctx.closePath();
  };
}

export function ellipse(cx: number, cy: number, rx: number, ry: number): Path {
  return ctx => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  };
}

export function box(x: number, y: number, width: number, height: number, radius = 0): Path {
  return ctx => {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
  };
}

export function polygon(radius: number, sides: number, rotation = 0): Path {
  return ctx => {
    ctx.beginPath();
    for (let index = 0; index < sides; index++) {
      const angle = rotation + (index / sides) * TAU;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.closePath();
  };
}

export interface SolidOptions {
  readonly material?: Material;
  /** Multiplied over the material; `undefined` keeps its own colour. */
  readonly color?: string;
  /** Field units one copy of the material covers. */
  readonly tile?: number;
  readonly light?: number;
  /** Shifts the material so neighbouring parts do not repeat the same wear. */
  readonly offset?: number;
}

/** A solid part: the scanned material, its paint, top-left light, a bevelled edge, a dark outline. */
export function solid(
  ctx: CanvasRenderingContext2D,
  materials: Materials,
  path: Path,
  { material = 'paint', color = LIVERY.hull, tile = 36, light = 1, offset = 0 }: SolidOptions = {}
): void {
  const image = materials[material];
  ctx.save();
  path(ctx);
  ctx.clip();
  const pattern = ctx.createPattern(image, 'repeat');
  pattern?.setTransform(
    new DOMMatrix().translateSelf(offset * 17, offset * 29).scaleSelf(tile / image.width)
  );
  ctx.fillStyle = pattern ?? LIVERY.hull;
  ctx.fillRect(-PAINT_BOX / 2, -PAINT_BOX / 2, PAINT_BOX, PAINT_BOX);
  if (color !== undefined) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = color;
    ctx.fillRect(-PAINT_BOX / 2, -PAINT_BOX / 2, PAINT_BOX, PAINT_BOX);
    ctx.globalCompositeOperation = 'source-over';
  }
  const shade = ctx.createLinearGradient(-30, -30, 30, 30);
  shade.addColorStop(0, `rgba(255,255,255,${0.22 * light})`);
  shade.addColorStop(0.5, 'rgba(255,255,255,0)');
  shade.addColorStop(1, `rgba(0,0,0,${0.45 * light})`);
  ctx.fillStyle = shade;
  ctx.fillRect(-PAINT_BOX / 2, -PAINT_BOX / 2, PAINT_BOX, PAINT_BOX);
  ctx.lineWidth = 3;
  ctx.translate(1.2, 1.2);
  path(ctx);
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.stroke();
  ctx.translate(-2.4, -2.4);
  path(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.stroke();
  ctx.restore();
  path(ctx);
  ctx.lineWidth = 0.7;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.stroke();
}

function line(ctx: CanvasRenderingContext2D, points: readonly Point[]): void {
  ctx.beginPath();
  points.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
}

/** A panel seam: a dark groove with a faint lit lip. */
export function seam(ctx: CanvasRenderingContext2D, points: readonly Point[]): void {
  ctx.save();
  ctx.lineWidth = 0.6;
  line(ctx, points);
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.stroke();
  ctx.translate(0.5, 0.5);
  line(ctx, points);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.stroke();
  ctx.restore();
}

export function mirroredSeam(ctx: CanvasRenderingContext2D, points: readonly Point[]): void {
  seam(ctx, points);
  seam(
    ctx,
    points.map(([x, y]): Point => [-x, y])
  );
}

export function rivets(ctx: CanvasRenderingContext2D, points: readonly Point[]): void {
  for (const [x, y] of points) {
    ctx.beginPath();
    ctx.arc(x, y, 0.7, 0, TAU);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - 0.25, y - 0.25, 0.45, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fill();
  }
}

/** A livery stripe painted across a part, on both sides, clipped to it. */
export function stripe(
  ctx: CanvasRenderingContext2D,
  path: Path,
  from: Point,
  to: Point,
  width: number,
  color: string = LIVERY.stripe
): void {
  ctx.save();
  path(ctx);
  ctx.clip();
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  line(ctx, [from, to]);
  ctx.stroke();
  line(ctx, [
    [-from[0], from[1]],
    [-to[0], to[1]],
  ]);
  ctx.stroke();
  ctx.restore();
}

/** A glass canopy with its sky reflection. */
export function canopy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number
): void {
  ctx.save();
  const glass = ctx.createRadialGradient(
    x - radiusX * 0.3,
    y - radiusY * 0.4,
    0,
    x,
    y,
    Math.max(radiusX, radiusY)
  );
  glass.addColorStop(0, '#5c7a99');
  glass.addColorStop(0.5, '#1b2836');
  glass.addColorStop(1, '#0a0f15');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, 0, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x - radiusX * 0.35, y - radiusY * 0.3, radiusX * 0.25, radiusY * 0.45, -0.3, 0, TAU);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fill();
  ctx.restore();
}

/** A gun barrel along +y from (x, y): a steel cylinder lit across its width. */
export function barrel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  length: number
): void {
  ctx.save();
  const steel = ctx.createLinearGradient(x - width / 2, 0, x + width / 2, 0);
  steel.addColorStop(0, '#22262b');
  steel.addColorStop(0.35, '#8b939c');
  steel.addColorStop(0.6, '#4a5058');
  steel.addColorStop(1, '#1b1e22');
  ctx.fillStyle = steel;
  ctx.fillRect(x - width / 2, y, width, length);
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 0.6;
  ctx.strokeRect(x - width / 2, y, width, length);
  ctx.restore();
}

/** A missile hung on a pylon, nose along +y. */
export function missile(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3a3f46';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 1.6, -5);
    ctx.lineTo(side * 4, -7.5);
    ctx.lineTo(side * 1.6, -3);
    ctx.fill();
  }
  const body = ctx.createLinearGradient(-1.8, 0, 1.8, 0);
  body.addColorStop(0, '#9aa0a8');
  body.addColorStop(0.4, '#f2f4f6');
  body.addColorStop(1, '#7c828a');
  ctx.fillStyle = body;
  ctx.fillRect(-1.8, -7, 3.6, 12);
  ctx.fillStyle = '#a8202c';
  ctx.beginPath();
  ctx.moveTo(-1.8, 5);
  ctx.quadraticCurveTo(0, 9.5, 1.8, 5);
  ctx.fill();
  ctx.restore();
}

/** The soft shadow a thing standing on the ground casts away from the light. */
export function castShadow(ctx: CanvasRenderingContext2D, path: Path, dx = 4, dy = 6): void {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (const spread of [0, 1.2, 2.4]) {
    ctx.save();
    ctx.translate(dx + spread, dy + spread);
    path(ctx);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** Yellow and black hazard bands across a part. */
export function hazard(ctx: CanvasRenderingContext2D, path: Path, band: number): void {
  ctx.save();
  path(ctx);
  ctx.clip();
  ctx.fillStyle = 'rgba(215,162,28,0.85)';
  for (let x = -60; x < 60; x += band * 2) {
    ctx.beginPath();
    ctx.moveTo(x, -60);
    ctx.lineTo(x + band, -60);
    ctx.lineTo(x + band + 120, 60);
    ctx.lineTo(x + 120, 60);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
