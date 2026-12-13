import { assertNever } from '@frozik/utils/assert/assertNever';

import { MOUNTS } from '../content/mounts';
import { STRUCTURES } from '../content/structures';
import type { FieldUnits } from '../units';
import type { GroundPlacement } from './level-definition';

const RESCUE_POD_FOOTPRINT = 12;
const HIDDEN_TARGET_FOOTPRINT = 10;

/** The radius a ground object claims on the terrain. */
export function footprintOf(placement: GroundPlacement): FieldUnits {
  switch (placement.kind) {
    case 'turret':
      return MOUNTS[placement.mount].footprint;
    case 'structure':
      return STRUCTURES[placement.structure].footprint;
    case 'anchored-asteroid':
      return placement.radius;
    case 'rescue-pod':
      return RESCUE_POD_FOOTPRINT;
    case 'hidden-target':
      return HIDDEN_TARGET_FOOTPRINT;
    default:
      return assertNever(placement);
  }
}
