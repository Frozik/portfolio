import { describe, expect, it } from 'vitest';

import { LEVEL_S1_L1 } from '../campaign/sector-1/level-1';
import { applyRun, medalsOf, rewardOf } from './run-result';
import { NEW_PILOT } from './save-data';

const flawless = {
  cleared: true,
  credits: 300,
  enemiesTotal: 40,
  enemiesKilled: 40,
  hullDamaged: false,
  podsTotal: 3,
  podsRescued: 3,
  cheated: false,
};

describe('run results', () => {
  it('awards every medal for a flawless clear', () => {
    expect(medalsOf(flawless)).toEqual(['kills-all', 'no-damage', 'rescue-all']);
  });

  it('gives no kill medal for leaving a single enemy alive', () => {
    expect(medalsOf({ ...flawless, enemiesKilled: 39 })).toEqual(['no-damage', 'rescue-all']);
  });

  it('awards nothing but the collected credits for a failed sortie', () => {
    const after = applyRun(NEW_PILOT, LEVEL_S1_L1, { ...flawless, cleared: false });
    expect(after.credits).toBe(300);
    expect(after.unlocked).toEqual(['S1-L1']);
  });

  it('pays the clear and medal bonuses once and opens the next level', () => {
    const once = applyRun(NEW_PILOT, LEVEL_S1_L1, flawless);
    expect(once.unlocked).toContain('S1-L2');
    expect(once.credits).toBeGreaterThan(300);
    const again = rewardOf(once, LEVEL_S1_L1, flawless);
    expect(again.clearBonus).toBe(0);
    expect(again.medalBonus).toBe(0);
  });

  it('leaves the save untouched after a boss-arena rehearsal and shows no reward', () => {
    const rehearsal = { ...LEVEL_S1_L1, practice: true };
    expect(applyRun(NEW_PILOT, rehearsal, flawless)).toBe(NEW_PILOT);
    expect(rewardOf(NEW_PILOT, rehearsal, flawless).collected).toBe(0);
  });

  describe('with a cheat code', () => {
    const cheated = { ...flawless, cheated: true };

    it('pays nothing and awards no medals, but counts the clear and opens the next level', () => {
      expect(rewardOf(NEW_PILOT, LEVEL_S1_L1, cheated)).toEqual({
        medals: [],
        newMedals: [],
        collected: 0,
        clearBonus: 0,
        medalBonus: 0,
      });
      const after = applyRun(NEW_PILOT, LEVEL_S1_L1, cheated);
      expect(after.credits).toBe(0);
      expect(after.unlocked).toEqual(['S1-L1', ...LEVEL_S1_L1.next]);
      expect(after.records[LEVEL_S1_L1.id]).toEqual({ cleared: true, cheated: true, medals: [] });
    });

    it('pays the clear bonus on the first honest clear and drops the cheat mark', () => {
      const afterCheat = applyRun(NEW_PILOT, LEVEL_S1_L1, cheated);
      expect(rewardOf(afterCheat, LEVEL_S1_L1, flawless).clearBonus).toBeGreaterThan(0);
      const afterHonest = applyRun(afterCheat, LEVEL_S1_L1, flawless);
      expect(afterHonest.records[LEVEL_S1_L1.id]?.cheated).toBeUndefined();
    });

    it('keeps an honest clear honest when the level is later replayed with cheats', () => {
      const honest = applyRun(NEW_PILOT, LEVEL_S1_L1, flawless);
      const after = applyRun(honest, LEVEL_S1_L1, cheated);
      expect(after.records[LEVEL_S1_L1.id]).toEqual(honest.records[LEVEL_S1_L1.id]);
      expect(after.credits).toBe(honest.credits);
    });
  });
});
