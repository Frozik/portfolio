import { assertNever } from '@frozik/utils/assert/assertNever';

import type { MountId } from '../../domain/content/mounts';
import type { StructureId } from '../../domain/content/structures';
import type { GroundPlacement } from '../../domain/level/level-definition';
import { type Animation, loopOf, STILL } from './animation';

const MOUNT_EXTENT = 30;
const ANCHOR_MARGIN = 24;

const MOUNT_ANIMATION: Readonly<Partial<Record<MountId, Animation>>> = {
  pillar: loopOf(12, 1.7),
};
/** The drill's three blades repeat every third of a turn, so its loop is a third as long. */
const STRUCTURE_ANIMATION: Readonly<Partial<Record<StructureId, Animation>>> = {
  drill: loopOf(12, 9),
  radar: loopOf(32, 1.6),
  vents: loopOf(12, 3),
};
const POD_PULSE = loopOf(12, 6);
const THRUSTER_FLICKER = loopOf(12, 2.6);

/** How far each building reaches from its centre, its cast shadow included. */
const STRUCTURE_EXTENT: Readonly<Record<StructureId, number>> = {
  drill: 32,
  tanks: 32,
  dome: 36,
  pit: 36,
  bunker: 34,
  radar: 24,
  hangar: 48,
  vents: 22,
};

export interface GroundLook {
  readonly name: string;
  readonly extent: number;
  readonly animation: Animation;
}

/** How a ground placement is baked: its atlas name, its reach and its animation loop. */
export function groundLook(
  placement: GroundPlacement,
  index: number,
  rescued: boolean,
  wrecked: boolean
): GroundLook {
  if (wrecked) {
    const intact = groundLook(placement, index, rescued, false);
    return {
      name:
        placement.kind === 'structure' ? `${intact.name}:wreck` : `${intact.name}:wreck:${index}`,
      extent: intact.extent,
      animation: STILL,
    };
  }
  switch (placement.kind) {
    case 'turret':
      return {
        name: `mount:${placement.mount}`,
        extent: MOUNT_EXTENT,
        animation: MOUNT_ANIMATION[placement.mount] ?? STILL,
      };
    case 'structure':
      return {
        name: `structure:${placement.structure}`,
        extent: STRUCTURE_EXTENT[placement.structure],
        animation: STRUCTURE_ANIMATION[placement.structure] ?? STILL,
      };
    case 'anchored-asteroid':
      return {
        name: `anchored:${index}`,
        extent: placement.radius + ANCHOR_MARGIN,
        animation: placement.anchor === 'thrusters' ? THRUSTER_FLICKER : STILL,
      };
    case 'rescue-pod':
      return {
        name: rescued ? 'pod:rescued' : 'pod',
        extent: MOUNT_EXTENT,
        animation: rescued ? STILL : POD_PULSE,
      };
    case 'hidden-target':
      return { name: 'hidden', extent: MOUNT_EXTENT, animation: STILL };
    default:
      return assertNever(placement);
  }
}
