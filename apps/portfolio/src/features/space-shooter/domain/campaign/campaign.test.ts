import { isNil } from 'lodash-es';
import { describe, expect, it } from 'vitest';

import { BOSS_HEALTH } from '../bosses/boss-definition';
import { BOSSES, type BossId } from '../bosses/bosses';
import { ENEMIES, type EnemyId } from '../content/enemies';
import { enemyForce } from '../level/enemy-force';
import type { WaveDefinition } from '../level/level-definition';
import { validateLevel } from '../level/validate-level';
import { CAMPAIGN, getLevel, isLevelOpen } from './campaign';

describe('campaign', () => {
  it.each(CAMPAIGN.map(level => [level.id, level] as const))(
    '%s passes every level rule',
    (_id, level) => {
      expect(validateLevel(level)).toEqual([]);
    }
  );

  it('gives every level its own id', () => {
    expect(new Set(CAMPAIGN.map(level => level.id)).size).toBe(CAMPAIGN.length);
  });

  it('opens only levels that exist', () => {
    const ids = new Set(CAMPAIGN.map(level => level.id));
    for (const level of CAMPAIGN) {
      expect(level.next.filter(next => !ids.has(next))).toEqual([]);
    }
  });

  it('opens a level a cleared level leads to, even if it was never unlocked', () => {
    const cleared = { cleared: true, medals: [] };
    const pilot = { unlocked: ['S1-L1' as const], records: { 'S1-L4': cleared } };
    expect(isLevelOpen(pilot, getLevel('S2-L1'))).toBe(true);
    expect(isLevelOpen(pilot, getLevel('S2-L2'))).toBe(false);
  });

  it('sends 5 % more enemy health in each level, and as much again in a boss level', () => {
    const steps = CAMPAIGN.slice(1).map((level, index) => ({
      id: level.id,
      step: Math.round((enemyForce(level) / enemyForce(CAMPAIGN[index])) * 100) / 100,
      expected: isNil(level.boss) ? 1.05 : 1,
    }));
    expect(steps.filter(({ step, expected }) => step !== expected)).toEqual([]);
  });

  it('arms the first level with guns that fall to three starter shots, 5 % sturdier each level outside the boss levels', () => {
    expect(CAMPAIGN[0].turretHealth).toBe(3);
    const steps = CAMPAIGN.slice(1).map((level, index) => ({
      id: level.id,
      step:
        Math.round(((level.turretHealth ?? 0) / (CAMPAIGN[index].turretHealth ?? 1)) * 100) / 100,
      expected: isNil(level.boss) ? 1.05 : 1,
    }));
    expect(steps.filter(({ step, expected }) => step !== expected)).toEqual([]);
  });

  it('brings that force in numbers of ships, not in tougher ones', () => {
    const toughness = CAMPAIGN.map(level => level.toughness ?? 1);
    expect(Math.min(...toughness)).toBeGreaterThan(0.8);
    expect(Math.max(...toughness)).toBeLessThan(1.35);
  });

  it('gives every boss past the first sector the same health, and every mini-boss its own', () => {
    const healthOf = (boss: BossId) => BOSSES[boss].parts.find(part => part.role === 'core')?.hp;
    const later = CAMPAIGN.filter(level => level.sector > 1).flatMap(level =>
      isNil(level.boss) ? [] : [level.boss.boss]
    );
    for (const boss of later) {
      expect(healthOf(boss)).toBe(BOSS_HEALTH[BOSSES[boss].tier]);
    }
  });

  it("keeps the first sector's bosses lighter, for a pilot who has only just begun", () => {
    for (const level of CAMPAIGN.filter(candidate => candidate.sector === 1)) {
      if (isNil(level.boss)) {
        continue;
      }
      const spec = BOSSES[level.boss.boss];
      const core = spec.parts.find(part => part.role === 'core');
      expect(core?.hp).toBeLessThan(BOSS_HEALTH[spec.tier] / 2);
    }
  });

  it('finds a level by its id', () => {
    expect(getLevel('S1-L3').boss?.boss).toBe('sentinel');
  });

  it('sends flocks of light ships through every level', () => {
    const LIGHT_HEALTH = 3;
    const isFlock = (wave: WaveDefinition): boolean =>
      wave.formation.type === 'chain' && ENEMIES[wave.enemy].hp <= LIGHT_HEALTH && wave.count >= 5;
    const flockless = CAMPAIGN.filter(level => level.waves.filter(isFlock).length < 5);
    expect(flockless.map(level => level.id)).toEqual([]);
  });

  it("brings in all four of a sector's own ships and its flock over its first two levels", () => {
    const met = new Set<EnemyId>(
      [...getLevel('S5-L1').waves, ...getLevel('S5-L2').waves].map(wave => wave.enemy)
    );
    const own: readonly EnemyId[] = [
      'shardling',
      'cryo',
      'frost-guard',
      'frost-lancer',
      'snowflake',
    ];
    expect(own.filter(enemy => !met.has(enemy))).toEqual([]);
  });
});
