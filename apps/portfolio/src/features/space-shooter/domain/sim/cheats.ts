import { assertNever } from '@frozik/utils/assert/assertNever';

import { fullyArmed } from '../hangar/derive-loadout';
import type { CheatCode } from './cheat-code';
import type { World } from './world';

const CHEAT_CHARGES = 50;

/** Bends the rules for the rest of this sortie only: nothing of it reaches the hangar. */
export function applyCheat(world: World, code: CheatCode): void {
  const { player } = world;
  world.stats.cheated = true;
  switch (code) {
    case 'iddqd':
      player.shieldTime = Number.POSITIVE_INFINITY;
      break;
    case 'idkfa':
      world.loadout = fullyArmed(world.loadout);
      player.charges.shield = { level: CHEAT_CHARGES, bought: 0 };
      player.charges.missiles = { level: CHEAT_CHARGES, bought: 0 };
      player.charges.ring = { level: CHEAT_CHARGES, bought: 0 };
      break;
    default:
      assertNever(code);
  }
}
