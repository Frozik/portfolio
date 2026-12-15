import { union } from 'lodash-es';

import type { LevelDefinition } from '../level/level-definition';
import type { MedalId, SaveData } from './save-data';

export interface RunOutcome {
  readonly cleared: boolean;
  readonly credits: number;
  readonly enemiesTotal: number;
  readonly enemiesKilled: number;
  readonly hullDamaged: boolean;
  readonly podsTotal: number;
  readonly podsRescued: number;
  /** A cheat code was used in the sortie. */
  readonly cheated: boolean;
}

export interface RunReward {
  readonly medals: readonly MedalId[];
  readonly newMedals: readonly MedalId[];
  readonly collected: number;
  readonly clearBonus: number;
  readonly medalBonus: number;
}

const CLEAR_BONUS = { base: 50, perSlot: 20 } as const;
const MEDAL_BONUS = { base: 20, perSlot: 10 } as const;

export function medalsOf(outcome: RunOutcome): readonly MedalId[] {
  if (!outcome.cleared || outcome.cheated) {
    return [];
  }
  const medals: MedalId[] = [];
  if (outcome.enemiesKilled >= outcome.enemiesTotal) {
    medals.push('kills-all');
  }
  if (!outcome.hullDamaged) {
    medals.push('no-damage');
  }
  if (outcome.podsRescued >= outcome.podsTotal) {
    medals.push('rescue-all');
  }
  return medals;
}

/** A secret level pays like a sector's last. */
const SLOT_WEIGHT = { secret: 4 } as const;
const SLOTS_PER_SECTOR = 4;

/** Levels pay more the further into the campaign they are. */
function slotWeight(level: LevelDefinition): number {
  const slot = typeof level.slot === 'number' ? level.slot : SLOT_WEIGHT[level.slot];
  return slot + (level.sector - 1) * SLOTS_PER_SECTOR;
}

const NOTHING = { medals: [], newMedals: [], collected: 0, clearBonus: 0, medalBonus: 0 } as const;

const isCleanClear = (
  record: { readonly cleared: boolean; readonly cheated?: boolean } | undefined
) => (record?.cleared ?? false) && record?.cheated !== true;

/**
 * Collected credits are always kept; the clear bonus and medal bonuses come once per level. A
 * sortie with a cheat code or a rehearsal pays nothing at all.
 */
export function rewardOf(save: SaveData, level: LevelDefinition, outcome: RunOutcome): RunReward {
  if (outcome.cheated || level.practice === true) {
    return NOTHING;
  }
  const record = save.records[level.id];
  const medals = medalsOf(outcome);
  const newMedals = medals.filter(medal => !(record?.medals ?? []).includes(medal));
  const weight = slotWeight(level);
  return {
    medals,
    newMedals,
    collected: outcome.credits,
    clearBonus:
      outcome.cleared && !isCleanClear(record)
        ? CLEAR_BONUS.base + CLEAR_BONUS.perSlot * weight
        : 0,
    medalBonus: newMedals.length * (MEDAL_BONUS.base + MEDAL_BONUS.perSlot * weight),
  };
}

export function applyRun(save: SaveData, level: LevelDefinition, outcome: RunOutcome): SaveData {
  if (level.practice === true) {
    return save;
  }
  const reward = rewardOf(save, level, outcome);
  const record = save.records[level.id];
  const cleared = (record?.cleared ?? false) || outcome.cleared;
  const clean = isCleanClear(record) || (outcome.cleared && !outcome.cheated);
  return {
    ...save,
    credits: save.credits + reward.collected + reward.clearBonus + reward.medalBonus,
    unlocked: outcome.cleared ? union(save.unlocked, level.next) : save.unlocked,
    records: {
      ...save.records,
      [level.id]: {
        cleared,
        ...(cleared && !clean ? { cheated: true } : {}),
        medals: union(record?.medals ?? [], reward.medals),
      },
    },
  };
}
