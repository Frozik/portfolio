import { isNil } from 'lodash-es';

import { ENEMIES } from '../content/enemies';
import { TURRETS, type TurretId } from '../content/turrets';
import type { GroundPlacement, LevelDefinition } from './level-definition';
import { screenToughness } from './screen-time';

function gunOf(item: GroundPlacement): TurretId | undefined {
  if (item.kind === 'turret' || item.kind === 'anchored-asteroid') {
    return item.turret;
  }
  return undefined;
}

/** The health of one of the level's guns: the level's own, or the catalogue's. */
export function turretHealthOf(
  level: Pick<LevelDefinition, 'turretHealth'>,
  turret: TurretId
): number {
  return level.turretHealth ?? TURRETS[turret].hp;
}

/** The health a level's waves of ships bring, before its toughness. */
export function shipForce(level: Pick<LevelDefinition, 'waves' | 'view'>): number {
  return level.waves.reduce((sum, wave) => {
    const movement = wave.movement ?? { id: ENEMIES[wave.enemy].movement };
    return sum + wave.count * ENEMIES[wave.enemy].hp * screenToughness(movement, level.view);
  }, 0);
}

/** The health of a level's guns. */
export function gunForce(level: Pick<LevelDefinition, 'ground' | 'turretHealth'>): number {
  return level.ground.reduce((sum, item) => {
    const turret = gunOf(item);
    return isNil(turret) ? sum : sum + turretHealthOf(level, turret);
  }, 0);
}

/** The health a level's ships and guns bring before its toughness; its boss is a measure of its own. */
export function rawEnemyForce(level: LevelDefinition): number {
  return shipForce(level) + gunForce(level);
}

/** The health of everything the level sends against the player, its boss aside. */
export function enemyForce(level: LevelDefinition): number {
  return shipForce(level) * (level.toughness ?? 1) + gunForce(level);
}
