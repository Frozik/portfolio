import type { LevelDefinition } from '../level/level-definition';
import type { SpecialKind } from './loadout';
import type { SaveData } from './save-data';

interface SpentSortie {
  readonly cheated: boolean;
  /** Bought charges the ship still carries. */
  readonly chargesLeft: Readonly<Record<SpecialKind, number>>;
}

/**
 * The hangar keeps the bought charges a sortie did not spend, whether it was cleared, lost or
 * left. A rehearsal and a cheated sortie leave the hangar as it was.
 */
export function keepChargesLeft(
  save: SaveData,
  level: Pick<LevelDefinition, 'practice'>,
  sortie: SpentSortie
): SaveData {
  if (level.practice === true || sortie.cheated) {
    return save;
  }
  const { specials } = save;
  return {
    ...save,
    specials: {
      shield: { ...specials.shield, charges: sortie.chargesLeft.shield },
      missiles: { ...specials.missiles, charges: sortie.chargesLeft.missiles },
      ring: { ...specials.ring, charges: sortie.chargesLeft.ring },
    },
  };
}
