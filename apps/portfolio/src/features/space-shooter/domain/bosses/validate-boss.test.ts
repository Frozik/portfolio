import { describe, expect, it } from 'vitest';

import type { BossSpec } from './boss-definition';
import { BOSSES } from './bosses';
import { HIVE } from './hive';
import { validateBoss } from './validate-boss';

function rulesOf(boss: BossSpec): readonly string[] {
  return validateBoss(boss).map(violation => violation.rule);
}

describe('validateBoss', () => {
  it.each(Object.entries(BOSSES))('accepts the %s from the catalogue', (_id, boss) => {
    expect(validateBoss(boss)).toEqual([]);
  });

  it('rejects a boss without a core', () => {
    expect(rulesOf({ ...HIVE, parts: HIVE.parts.filter(part => part.role !== 'core') })).toContain(
      'single-core'
    );
  });

  it('rejects a weapon mounted on a part the boss does not have', () => {
    const [first, ...rest] = HIVE.phases;
    const phases = [
      { ...first, weapons: [{ part: 'tail', weapon: first.weapons[0].weapon }] },
      ...rest,
    ];
    expect(rulesOf({ ...HIVE, phases })).toContain('known-parts');
  });

  it('rejects phases whose thresholds do not fall to zero', () => {
    const phases = HIVE.phases.map(phase => ({ ...phase, untilHp: 0.5 }));
    expect(rulesOf({ ...HIVE, phases })).toContain('phase-thresholds');
  });

  it('rejects a part that breaks off twice', () => {
    const phases = HIVE.phases.map(phase => ({
      ...phase,
      actions: [...phase.actions, ...HIVE.phases[1].actions],
    }));
    expect(rulesOf({ ...HIVE, phases })).toContain('detach-once');
  });

  it('rejects a part that slides out in a phase the boss never reaches', () => {
    const boss = {
      ...BOSSES.chameleon,
      parts: BOSSES.chameleon.parts.map(part =>
        part.id === 'laser-left' ? { ...part, deploysIn: 7 } : part
      ),
    };
    expect(validateBoss(boss).map(violation => violation.rule)).toContain('part-phases');
  });

  it('rejects a move that takes no time', () => {
    const [first, ...rest] = HIVE.phases;
    const phases = [{ ...first, program: [{ kind: 'hold' as const, duration: 0 }] }, ...rest];
    expect(rulesOf({ ...HIVE, phases })).toContain('positive-durations');
  });
});
