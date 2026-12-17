import { MEDALS, type MedalId, type SaveData } from '../hangar/save-data';
import type { LevelDefinition } from '../level/level-definition';

/** A sector wears a medal once every one of its levels has won it. */
export function sectorMedals(
  records: SaveData['records'],
  levels: readonly Pick<LevelDefinition, 'id'>[]
): readonly MedalId[] {
  return MEDALS.filter(medal =>
    levels.every(level => records[level.id]?.medals.includes(medal) === true)
  );
}
