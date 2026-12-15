import { isNil } from 'lodash-es';

import type { LevelDefinition } from '../level/level-definition';

/** Seconds of flight before the arena's boss arrives. */
const ARENA_BOSS_SECONDS = 2;

/**
 * A rehearsal of every boss fight: each campaign level that ends with a boss, stripped to the
 * boss alone, which arrives moments after the start. Its health, music and ground stay the
 * campaign's, so the fight is the one the pilot meets there.
 */
export function bossArena(campaign: readonly LevelDefinition[]): readonly LevelDefinition[] {
  return campaign.flatMap(level =>
    isNil(level.boss)
      ? []
      : [
          {
            ...level,
            id: `S${level.sector}-arena-${level.slot}`,
            practice: true,
            ground: [],
            hazards: [],
            waves: [],
            events: [],
            pickups: [],
            next: [],
            boss: { ...level.boss, at: ARENA_BOSS_SECONDS * level.track.speed },
          },
        ]
  );
}
