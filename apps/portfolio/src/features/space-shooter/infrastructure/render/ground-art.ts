import { assertNever } from '@frozik/utils/assert/assertNever';

import type { MountId } from '../../domain/content/mounts';
import type { GroundPlacement } from '../../domain/level/level-definition';
import {
  box,
  castShadow,
  ellipse,
  hazard,
  LIVERY,
  type Materials,
  polygon,
  rivets,
  solid,
} from './metal-art';
import { glowDot, glowStroke, PALETTE, TAU, withAlpha } from './neon';
import { clampAnchor, drawRock, stonePattern, thrusterAnchor } from './rock-art';
import { paintStructure } from './structure-art';
import { debris, scorch } from './wreck-art';

const SNOW = 'rgba(225,242,255,0.55)';
const BASALT = '#5a4a44';

const ringOf = (count: number, radius: number, turn = 0): readonly (readonly [number, number])[] =>
  Array.from({ length: count }, (_, index) => {
    const angle = turn + (index / count) * TAU;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius] as const;
  });

/** The base a turret stands on, built for its territory. */
function paintMount(
  ctx: CanvasRenderingContext2D,
  materials: Materials,
  mount: MountId,
  time: number
): void {
  switch (mount) {
    case 'pad': {
      const pad = polygon(17, 8, Math.PI / 8);
      castShadow(ctx, pad);
      solid(ctx, materials, pad, { material: 'concrete', color: undefined, tile: 60, light: 0.8 });
      rivets(ctx, ringOf(8, 13.5, 0.4));
      break;
    }
    case 'bunker': {
      const bunker = box(-17, -17, 34, 34, 10);
      castShadow(ctx, bunker);
      solid(ctx, materials, bunker, { material: 'concrete', color: '#b4c2cc', tile: 50 });
      ctx.save();
      bunker(ctx);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(-6, -8, 16, 0, TAU);
      ctx.fillStyle = SNOW;
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'pillar': {
      const pillar = polygon(17, 6, Math.PI / 6);
      castShadow(ctx, pillar, 5, 7);
      solid(ctx, materials, pillar, { material: 'stone', color: BASALT, tile: 50 });
      pillar(ctx);
      ctx.globalAlpha = 0.35 + 0.2 * Math.sin(time * 1.7);
      glowStroke(ctx, PALETTE.elite, 1.4, 8);
      ctx.globalAlpha = 1;
      break;
    }
    case 'platform': {
      const deck = polygon(18, 4);
      castShadow(ctx, deck, 6, 9);
      solid(ctx, materials, deck, { material: 'tread', color: '#7f8590', tile: 24 });
      for (const [x, y] of ringOf(4, 14)) {
        glowDot(ctx, x, y, 2.4, PALETTE.ion);
      }
      break;
    }
    case 'hull': {
      const plate = box(-15, -15, 30, 30, 1);
      solid(ctx, materials, plate, { material: 'tread', color: '#6c707a', tile: 24 });
      hazard(ctx, box(-15, 12, 30, 3), 2.4);
      rivets(ctx, [
        [-12, -12],
        [12, -12],
        [-12, 9],
        [12, 9],
      ]);
      break;
    }
    default:
      assertNever(mount);
  }
}

function paintPod(
  ctx: CanvasRenderingContext2D,
  materials: Materials,
  rescued: boolean,
  time: number
): void {
  const capsule = box(-10, -14, 20, 28, 9);
  castShadow(ctx, capsule);
  solid(ctx, materials, capsule, { color: '#d8dde2', tile: 30 });
  solid(ctx, materials, ellipse(0, 4, 6, 6), { material: 'tread', color: LIVERY.steel, tile: 10 });
  glowDot(ctx, 0, -9, rescued ? 2 : 3 + 2 * Math.sin(time * 6), PALETTE.heal);
}

/**
 * Paints what stands on the ground at the origin: the turret's base without its head, a rock with
 * its anchors, a building, a rescue pod. The head, the hit flash and the rescue ring are drawn
 * over it by the renderer. A wrecked one is burnt and strewn with debris.
 */
export function paintGroundBase(
  ctx: CanvasRenderingContext2D,
  materials: Materials,
  placement: GroundPlacement,
  index: number,
  rescued: boolean,
  wrecked: boolean,
  time: number
): void {
  switch (placement.kind) {
    case 'turret':
      paintMount(ctx, materials, placement.mount, time);
      if (wrecked) {
        scorch(ctx, 14, index);
        debris(ctx, 16, index, 6);
      }
      break;
    case 'anchored-asteroid':
      drawRock(ctx, placement.radius, index * 97, 0, stonePattern(ctx, materials.stone, index));
      if (placement.anchor === 'thrusters') {
        thrusterAnchor(ctx, materials, placement.radius, time, index);
      } else {
        clampAnchor(ctx, materials, placement.radius, index * 97);
      }
      if (wrecked) {
        scorch(ctx, 10, index);
        debris(ctx, 10, index, 4);
      }
      break;
    case 'structure':
      paintStructure(ctx, materials, placement.structure, time, wrecked);
      break;
    case 'rescue-pod':
      paintPod(ctx, materials, rescued, time);
      break;
    case 'hidden-target':
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, TAU);
      glowStroke(ctx, withAlpha(PALETTE.gold, 0.9), 1.2, 8);
      break;
    default:
      assertNever(placement);
  }
}
