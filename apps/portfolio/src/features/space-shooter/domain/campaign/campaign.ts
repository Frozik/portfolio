import { assert } from '@frozik/utils/assert/assert';
import { assertNever } from '@frozik/utils/assert/assertNever';
import { isNil } from 'lodash-es';

import { IMPULSE_DAMAGE } from '../hangar/front-weapons';
import type { SaveData } from '../hangar/save-data';
import { gunForce, rawEnemyForce, shipForce } from '../level/enemy-force';
import type { LevelDefinition, LevelId, WaveDefinition } from '../level/level-definition';
import { bossArena } from './boss-arena';
import { LEVEL_S1_L1 } from './sector-1/level-1';
import { LEVEL_S1_L2 } from './sector-1/level-2';
import { LEVEL_S1_L3 } from './sector-1/level-3';
import { LEVEL_S1_L4 } from './sector-1/level-4';
import { SECTOR_2 } from './sector-2';
import { SECTOR_3 } from './sector-3';
import { SECTOR_4 } from './sector-4';
import { SECTOR_5 } from './sector-5';
import { SECTOR_6 } from './sector-6';
import { SECTOR_7 } from './sector-7';
import { SECTOR_8 } from './sector-8';
import { SECTOR_9 } from './sector-9';
import { SECTOR_10 } from './sector-10';

/** A level without a boss sends this much more health against the player than the one before. */
const FORCE_GROWTH = 1.05;
/** A gun of the campaign's first level falls to this many shots of the starter gun. */
const FIRST_TURRET_HITS = 3;

/** How wide a line or wedge may spread, and how long a chain may run, once it is crowded. */
const CROWD_LIMIT = { spread: 480, chain: 12 } as const;

/** The most ships a wave of this formation can take before it spills off the field. */
function capacityOf(wave: WaveDefinition): number | undefined {
  if (wave.flock === true) {
    return undefined;
  }
  switch (wave.formation.type) {
    case 'line':
    case 'wedge':
      return Math.floor(CROWD_LIMIT.spread / wave.formation.gap) + 1;
    case 'chain':
      return CROWD_LIMIT.chain;
    case 'pair':
    case 'single':
      return undefined;
    default:
      return assertNever(wave.formation);
  }
}

/** The level with its lines, wedges and chains grown or thinned to bring `force` in all. */
function crowded(level: LevelDefinition, force: number): LevelDefinition {
  const flexible = level.waves.filter(wave => !isNil(capacityOf(wave)));
  const flexibleForce = shipForce({ ...level, waves: flexible });
  const fixedForce = rawEnemyForce(level) - flexibleForce;
  const scale = flexibleForce > 0 ? Math.max(0, force - fixedForce) / flexibleForce : 1;
  const waves = level.waves.map(wave => {
    const capacity = capacityOf(wave);
    return isNil(capacity)
      ? wave
      : { ...wave, count: Math.min(capacity, Math.max(1, Math.round(wave.count * scale))) };
  });
  return { ...level, waves };
}

/**
 * Evens the campaign's climb: a level's ships and guns carry 5 % more health than the level
 * before it, and a level with a mini-boss or a boss as much as the one before — its boss is the
 * step up. Each gun grows by the same step, from three shots of the starter gun on the first
 * level. The ships' force comes in numbers — more ships in their lines, wedges and chains — and
 * only what rounding and full formations leave over is made up in toughness.
 */
function paced(levels: readonly LevelDefinition[]): readonly LevelDefinition[] {
  let turretHealth = (FIRST_TURRET_HITS * IMPULSE_DAMAGE) / FORCE_GROWTH;
  let force =
    rawEnemyForce({ ...levels[0], turretHealth: turretHealth * FORCE_GROWTH }) / FORCE_GROWTH;
  return levels.map(level => {
    const growth = isNil(level.boss) ? FORCE_GROWTH : 1;
    force *= growth;
    turretHealth *= growth;
    const dense = crowded({ ...level, turretHealth }, force);
    return { ...dense, toughness: (force - gunForce(dense)) / shipForce(dense) };
  });
}

/** In campaign order: finishing a level opens its `next`. */
export const CAMPAIGN: readonly LevelDefinition[] = paced([
  LEVEL_S1_L1,
  LEVEL_S1_L2,
  LEVEL_S1_L3,
  LEVEL_S1_L4,
  ...SECTOR_2,
  ...SECTOR_3,
  ...SECTOR_4,
  ...SECTOR_5,
  ...SECTOR_6,
  ...SECTOR_7,
  ...SECTOR_8,
  ...SECTOR_9,
  ...SECTOR_10,
]);

/** One rehearsal level per boss of the campaign, in campaign order. */
export const BOSS_ARENA: readonly LevelDefinition[] = bossArena(CAMPAIGN);

/**
 * Whether the pilot may fly the level: once it is unlocked, or once a level that leads to it is
 * cleared — so a sector added after the pilot cleared the one before it opens all the same.
 */
export function isLevelOpen(
  save: Pick<SaveData, 'unlocked' | 'records'>,
  level: LevelDefinition
): boolean {
  return (
    level.practice === true ||
    save.unlocked.includes(level.id) ||
    CAMPAIGN.some(
      before => save.records[before.id]?.cleared === true && before.next.includes(level.id)
    )
  );
}

export function getLevel(id: LevelId): LevelDefinition {
  const level = [...CAMPAIGN, ...BOSS_ARENA].find(candidate => candidate.id === id);
  assert(!isNil(level), `unknown level ${id}`);
  return level;
}
