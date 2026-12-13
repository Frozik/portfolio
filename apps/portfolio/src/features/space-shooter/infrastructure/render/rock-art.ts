import { createRandom } from '@frozik/utils/math/random';

import { box, ellipse, LIVERY, type Materials, type Path, solid } from './metal-art';
import { flame, TAU } from './neon';

function rockOutline(ctx: CanvasRenderingContext2D, radius: number, seed: number): void {
  const random = createRandom(seed);
  ctx.beginPath();
  for (let index = 0; index < 11; index++) {
    const angle = (index / 11) * TAU;
    const reach = radius * (0.82 + random.next() * 0.36);
    if (index === 0) {
      ctx.moveTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
    } else {
      ctx.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
    }
  }
  ctx.closePath();
}

const ROCK_BASE = '#3a332d';
/** Field units one copy of the stone texture covers on a rock. */
const STONE_TILE = 150;
const STONE_OFFSET = { x: 37, y: 61 } as const;
const ROCK_RIM = 'rgba(190,170,150,0.35)';

/**
 * A rock cut from the stone texture (turned with the rock) and shaded as a lump lit from the top
 * left (not turned, so the light stays put while it tumbles). A flat stone colour stands in
 * until the texture has loaded.
 */
export function drawRock(
  ctx: CanvasRenderingContext2D,
  radius: number,
  seed: number,
  rotation: number,
  stone: CanvasPattern | undefined
): void {
  ctx.save();
  ctx.rotate(rotation);
  rockOutline(ctx, radius, seed);
  ctx.fillStyle = stone ?? ROCK_BASE;
  ctx.fill();
  ctx.rotate(-rotation);
  const shade = ctx.createRadialGradient(
    -radius * 0.45,
    -radius * 0.45,
    radius * 0.1,
    0,
    0,
    radius * 1.15
  );
  shade.addColorStop(0, 'rgba(255,240,220,0.16)');
  shade.addColorStop(0.5, 'rgba(0,0,0,0.12)');
  shade.addColorStop(1, 'rgba(0,0,0,0.8)');
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.strokeStyle = ROCK_RIM;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

const CLAMP_JAW: Path = ctx => {
  ctx.beginPath();
  ctx.moveTo(-5, -5);
  ctx.lineTo(6, -3);
  ctx.lineTo(6, 3);
  ctx.lineTo(-5, 5);
  ctx.closePath();
};

/** A steel fitting: the anchors and clamps that hold a rock in place. */
function fitting(ctx: CanvasRenderingContext2D, materials: Materials, path: Path): void {
  solid(ctx, materials, path, { material: 'tread', color: LIVERY.steel, tile: 14 });
}

export function thrusterAnchor(
  ctx: CanvasRenderingContext2D,
  materials: Materials,
  radius: number,
  time: number,
  seed: number
): void {
  for (let index = 0; index < 4; index++) {
    const angle = Math.PI / 4 + (index * Math.PI) / 2;
    const px = Math.cos(angle) * (radius + 3);
    const py = Math.sin(angle) * (radius + 3);
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * radius * 0.7, Math.sin(angle) * radius * 0.7);
    ctx.lineTo(px, py);
    ctx.strokeStyle = '#7d8c97';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle - Math.PI / 2);
    if (Math.sin(time * 2.6 + index * 1.9 + seed) > 0.55) {
      flame(ctx, 0, 5, 14, 3.2, time, '#bfe6ff');
    }
    fitting(ctx, materials, box(-4, -3.5, 8, 8, 2));
    ctx.restore();
  }
}

export function clampAnchor(
  ctx: CanvasRenderingContext2D,
  materials: Materials,
  radius: number,
  seed: number
): void {
  ctx.save();
  rockOutline(ctx, radius, seed);
  ctx.clip();
  for (const angle of [0.5, -0.9]) {
    ctx.save();
    ctx.rotate(angle);
    solid(ctx, materials, box(-radius * 1.3, -2.6, radius * 2.6, 5.2), {
      material: 'tread',
      color: LIVERY.steel,
      tile: 14,
    });
    ctx.restore();
  }
  ctx.restore();
  for (let index = 0; index < 3; index++) {
    ctx.save();
    ctx.rotate(-Math.PI / 2 + (index * TAU) / 3 + 0.3);
    ctx.translate(radius - 1, 0);
    fitting(ctx, materials, CLAMP_JAW);
    fitting(ctx, materials, ellipse(15, 0, 2.2, 2.2));
    ctx.restore();
  }
}

/** The stone texture as a pattern, shifted by `seed` so each rock shows a different part of it. */
export function stonePattern(
  ctx: CanvasRenderingContext2D,
  stone: HTMLImageElement | ImageBitmap,
  seed: number
): CanvasPattern | undefined {
  const pattern = ctx.createPattern(stone, 'repeat') ?? undefined;
  pattern?.setTransform(
    new DOMMatrix()
      .translateSelf((seed * STONE_OFFSET.x) % STONE_TILE, (seed * STONE_OFFSET.y) % STONE_TILE)
      .scaleSelf(STONE_TILE / stone.width)
  );
  return pattern;
}

/** A drifting rock without its shading: the renderer lights it so the light stays put as it turns. */
export function paintStone(
  ctx: CanvasRenderingContext2D,
  radius: number,
  seed: number,
  stone: CanvasPattern | undefined
): void {
  rockOutline(ctx, radius, seed);
  ctx.fillStyle = stone ?? ROCK_BASE;
  ctx.fill();
  ctx.strokeStyle = ROCK_RIM;
  ctx.lineWidth = 1;
  ctx.stroke();
}
