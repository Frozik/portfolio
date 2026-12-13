import { isNil } from 'lodash-es';

import type { OwnedWeapon } from '../hangar/loadout';
import type { WeaponChoice, World } from './world';

function nextOf(
  arsenal: readonly OwnedWeapon[],
  current: OwnedWeapon['kind']
): OwnedWeapon['kind'] {
  const index = arsenal.findIndex(weapon => weapon.kind === current);
  return arsenal[(index + 1) % arsenal.length].kind;
}

function kindOf(
  arsenal: readonly OwnedWeapon[],
  current: OwnedWeapon['kind'],
  choice: WeaponChoice
): OwnedWeapon['kind'] | undefined {
  if (choice === 'next') {
    return nextOf(arsenal, current);
  }
  return typeof choice === 'string' ? choice : arsenal[choice.slot]?.kind;
}

/** Switches the ship to a weapon it carries; a weapon it does not own is ignored. */
export function chooseWeapon(world: World, choice: WeaponChoice): void {
  const { arsenal } = world.loadout;
  if (arsenal.length === 0) {
    return;
  }
  const kind = kindOf(arsenal, world.player.weapon, choice);
  if (isNil(kind) || isNil(arsenal.find(weapon => weapon.kind === kind))) {
    return;
  }
  world.player.weapon = kind;
}
