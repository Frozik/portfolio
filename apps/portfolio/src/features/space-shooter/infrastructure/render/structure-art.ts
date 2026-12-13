import { assertNever } from '@frozik/utils/assert/assertNever';

import type { StructureId } from '../../domain/content/structures';
import {
  box,
  canopy,
  castShadow,
  ellipse,
  hazard,
  LIVERY,
  type Materials,
  type Path,
  rivets,
  seam,
  solid,
} from './metal-art';
import { glowDot, PALETTE, TAU, withAlpha } from './neon';
import { cracks, debris, scorch, tornHole } from './wreck-art';

const WHITE_TANK = '#c4c8cc';
const WARM_WINDOW = '#ffc870';
const BURNT = '#3b3733';

const concrete = (
  ctx: CanvasRenderingContext2D,
  materials: Materials,
  path: Path,
  wrecked: boolean
): void => {
  castShadow(ctx, path);
  solid(ctx, materials, path, {
    material: 'concrete',
    color: wrecked ? '#8a8680' : undefined,
    tile: 60,
    light: 0.8,
  });
};

/** A drill blade from the hub out; a wrecked one is bent at the tip and sags off its line. */
function blade(bend: number): Path {
  return ctx => {
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(9, -3);
    ctx.lineTo(14, -3.5 + bend * 7);
    ctx.lineTo(13, 3.5 + bend * 7);
    ctx.lineTo(9, 3);
    ctx.lineTo(0, 2);
    ctx.closePath();
  };
}

/** Bends of the three blades of a wrecked drill: one buckled hard, two twisted less. */
const BENT_BLADES = [0.9, -0.45, 0.2] as const;

function drill(
  ctx: CanvasRenderingContext2D,
  materials: Materials,
  time: number,
  wrecked: boolean
): void {
  concrete(ctx, materials, box(-22, -22, 44, 44, 3), wrecked);
  const deck = ellipse(0, 0, 16, 16);
  solid(ctx, materials, deck, {
    material: 'tread',
    color: wrecked ? BURNT : LIVERY.steel,
    tile: 24,
  });
  hazard(ctx, box(-22, 18, 44, 4), 3);
  if (wrecked) {
    scorch(ctx, 20, 1);
  } else {
    glowDot(ctx, 0, 0, 10, withAlpha(PALETTE.gold, 0.8));
  }
  ctx.save();
  ctx.rotate(wrecked ? 0.4 : time * 3);
  for (let index = 0; index < 3; index++) {
    ctx.rotate(TAU / 3);
    solid(ctx, materials, blade(wrecked ? BENT_BLADES[index] : 0), {
      material: 'tread',
      color: wrecked ? '#6e6964' : '#b0b6bc',
      tile: 12,
    });
  }
  ctx.restore();
  if (wrecked) {
    debris(ctx, 22, 2, 7);
  }
}

function tanks(ctx: CanvasRenderingContext2D, materials: Materials, wrecked: boolean): void {
  solid(ctx, materials, box(-6, -2, 12, 4), { material: 'tread', color: LIVERY.steel, tile: 10 });
  for (const x of [-15, 15]) {
    const tank = ellipse(x, 0, 12, 12);
    castShadow(ctx, tank);
    solid(ctx, materials, tank, { color: wrecked ? '#8d8f91' : WHITE_TANK, tile: 40, offset: x });
    for (let index = 0; index < 4; index++) {
      const angle = (index / 4) * TAU + 0.4;
      seam(ctx, [
        [x + Math.cos(angle) * 5, Math.sin(angle) * 5],
        [x + Math.cos(angle) * 11, Math.sin(angle) * 11],
      ]);
    }
    if (wrecked) {
      tornHole(ctx, x + 2, -1, 7, x);
    } else {
      solid(ctx, materials, ellipse(x, 0, 3.5, 3.5), {
        material: 'tread',
        color: LIVERY.steel,
        tile: 8,
      });
    }
  }
  if (wrecked) {
    scorch(ctx, 26, 3);
    debris(ctx, 26, 4, 8);
  }
}

function dome(ctx: CanvasRenderingContext2D, materials: Materials, wrecked: boolean): void {
  const shell = ellipse(0, 0, 26, 26);
  castShadow(ctx, shell, 5, 7);
  solid(ctx, materials, shell, {
    material: 'concrete',
    color: wrecked ? '#6f6c68' : '#9aa3a8',
    tile: 50,
  });
  canopy(ctx, 0, 0, 18, 18);
  for (let index = 0; index < 6; index++) {
    const angle = (index / 6) * TAU;
    seam(ctx, [
      [Math.cos(angle) * 6, Math.sin(angle) * 6],
      [Math.cos(angle) * 18, Math.sin(angle) * 18],
    ]);
  }
  if (wrecked) {
    tornHole(ctx, 3, 2, 8, 5);
    cracks(ctx, 18, 6, 7);
    scorch(ctx, 12, 7);
    return;
  }
  for (let index = 0; index < 4; index++) {
    glowDot(ctx, -8 + (index % 2) * 14, -6 + Math.floor(index / 2) * 12, 2.6, WARM_WINDOW);
  }
}

function pit(ctx: CanvasRenderingContext2D, materials: Materials): void {
  solid(ctx, materials, ellipse(0, 0, 34, 24), {
    material: 'concrete',
    color: '#7a6a58',
    tile: 50,
  });
  ctx.beginPath();
  ctx.ellipse(0, 1, 28, 18, 0, 0, TAU);
  ctx.fillStyle = '#0b0806';
  ctx.fill();
  glowDot(ctx, 0, 2, 16, withAlpha(PALETTE.gold, 0.55));
}

function bunker(ctx: CanvasRenderingContext2D, materials: Materials, wrecked: boolean): void {
  concrete(ctx, materials, box(-24, -16, 48, 32, 6), wrecked);
  solid(ctx, materials, box(-18, -10, 36, 18, 3), {
    material: 'concrete',
    color: wrecked ? '#5f5c58' : '#8c9196',
    tile: 40,
  });
  for (const x of [-10, 0, 10]) {
    ctx.fillStyle = '#0b0d10';
    ctx.fillRect(x - 3, 11, 6, 2.4);
    if (!wrecked) {
      glowDot(ctx, x, 12, 2.4, PALETTE.enemy);
    }
  }
  rivets(ctx, [
    [-20, -12],
    [20, -12],
    [-20, 12],
    [20, 12],
  ]);
  if (wrecked) {
    tornHole(ctx, -4, -2, 7, 8);
    cracks(ctx, 16, 9, 5);
    scorch(ctx, 20, 10);
    debris(ctx, 24, 11, 6);
  }
}

function radar(
  ctx: CanvasRenderingContext2D,
  materials: Materials,
  time: number,
  wrecked: boolean
): void {
  concrete(ctx, materials, box(-10, -10, 20, 20, 2), wrecked);
  if (wrecked) {
    scorch(ctx, 12, 12);
    ctx.save();
    ctx.translate(5, 4);
    ctx.rotate(0.9);
    solid(
      ctx,
      materials,
      halfCtx => {
        halfCtx.beginPath();
        halfCtx.ellipse(0, 0, 13, 4.5, 0, Math.PI * 0.1, Math.PI * 0.95);
        halfCtx.closePath();
      },
      { material: 'tread', color: '#7c7f83', tile: 14 }
    );
    ctx.restore();
    debris(ctx, 14, 13, 5);
    return;
  }
  ctx.save();
  ctx.rotate(time * 1.6);
  const dish = ellipse(0, 0, 13, 4.5);
  castShadow(ctx, dish, 2, 3);
  solid(ctx, materials, dish, { material: 'tread', color: '#c9ced3', tile: 14 });
  seam(ctx, [
    [0, -4],
    [0, 4],
  ]);
  ctx.restore();
  glowDot(ctx, 0, 0, 2.2, PALETTE.enemy);
}

function hangar(ctx: CanvasRenderingContext2D, materials: Materials, wrecked: boolean): void {
  const roof = box(-36, -18, 72, 36, 2);
  castShadow(ctx, roof, 6, 8);
  solid(ctx, materials, roof, {
    material: 'tread',
    color: wrecked ? '#4a4c50' : '#6d7278',
    tile: 40,
  });
  for (const x of [-24, -12, 0, 12, 24]) {
    seam(ctx, [
      [x, -18],
      [x, 18],
    ]);
  }
  ctx.fillStyle = '#120a08';
  ctx.fillRect(-20, 12, 40, 6);
  if (wrecked) {
    tornHole(ctx, -8, -3, 11, 14);
    tornHole(ctx, 14, 4, 7, 15);
    scorch(ctx, 30, 16);
    debris(ctx, 34, 17, 10);
    return;
  }
  glowDot(ctx, 0, 16, 14, withAlpha('#ff8a3a', 0.6));
}

function vents(ctx: CanvasRenderingContext2D, materials: Materials, time: number): void {
  solid(ctx, materials, box(-17, -15, 34, 30, 2), {
    material: 'tread',
    color: '#5b6066',
    tile: 20,
  });
  for (let row = 0; row < 3; row++) {
    ctx.fillStyle = '#0d0b0a';
    ctx.fillRect(-14, -12 + row * 10, 28, 5);
    ctx.fillStyle = withAlpha(PALETTE.elite, 0.3 + 0.25 * Math.sin(time * 3 + row));
    ctx.fillRect(-14, -12 + row * 10, 28, 5);
  }
}

/**
 * A building on the ground at the origin, lit from the top left, casting its shadow. A wrecked
 * one is burnt, torn and dark, and nothing on it moves any more.
 */
export function paintStructure(
  ctx: CanvasRenderingContext2D,
  materials: Materials,
  structure: StructureId,
  time: number,
  wrecked: boolean
): void {
  switch (structure) {
    case 'drill':
      drill(ctx, materials, time, wrecked);
      break;
    case 'tanks':
      tanks(ctx, materials, wrecked);
      break;
    case 'dome':
      dome(ctx, materials, wrecked);
      break;
    case 'pit':
      pit(ctx, materials);
      break;
    case 'bunker':
      bunker(ctx, materials, wrecked);
      break;
    case 'radar':
      radar(ctx, materials, time, wrecked);
      break;
    case 'hangar':
      hangar(ctx, materials, wrecked);
      break;
    case 'vents':
      vents(ctx, materials, time);
      break;
    default:
      assertNever(structure);
  }
}
