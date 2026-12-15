import { describe, expect, it } from 'vitest';

import { LEVEL_S1_L1 } from '../campaign/sector-1/level-1';
import type { LevelDefinition } from './level-definition';
import { validateLevel } from './validate-level';

function rulesOf(level: LevelDefinition): readonly string[] {
  return validateLevel(level).map(violation => violation.rule);
}

const base = LEVEL_S1_L1;

describe('validateLevel', () => {
  it('accepts the training level', () => {
    expect(validateLevel(base)).toEqual([]);
  });

  it('rejects two waves with one id', () => {
    expect(rulesOf({ ...base, waves: [...base.waves, base.waves[0]] })).toContain('unique-ids');
  });

  it('rejects a wave that waits for something the level does not have', () => {
    const waves = [
      { ...base.waves[1], trigger: { after: 'nobody', when: 'gone' as const, delay: 0 } },
    ];
    expect(rulesOf({ ...base, waves })).toContain('known-trigger');
  });

  it('rejects waves that wait for each other', () => {
    const waves = [
      { ...base.waves[0], id: 'a', trigger: { after: 'b', when: 'gone' as const, delay: 0 } },
      { ...base.waves[0], id: 'b', trigger: { after: 'a', when: 'gone' as const, delay: 0 } },
    ];
    expect(rulesOf({ ...base, waves })).toContain('trigger-cycle');
  });

  it('rejects a carrier position past the end of its wave', () => {
    expect(rulesOf({ ...base, waves: [{ ...base.waves[0], carriers: [9] }] })).toContain(
      'wave-shape'
    );
  });

  it('rejects a turret standing out of the world', () => {
    const ground = [
      { kind: 'turret' as const, at: 5000, x: 5, turret: 'twin' as const, mount: 'pad' as const },
    ];
    expect(rulesOf({ ...base, ground })).toContain('within-field');
  });

  it('rejects ground objects on top of each other', () => {
    expect(
      rulesOf({ ...base, ground: [...base.ground, { ...base.ground[0], id: 'twin' }] })
    ).toContain('overlap');
  });

  it('rejects a mount that does not belong to the terrain under it', () => {
    const ground = [
      {
        kind: 'turret' as const,
        at: 4800,
        x: 270,
        turret: 'light' as const,
        mount: 'pillar' as const,
      },
    ];
    expect(rulesOf({ ...base, ground })).toContain('terrain-fit');
  });

  it('rejects terrain with a gap', () => {
    expect(
      rulesOf({ ...base, terrain: [{ ...base.terrain[0] }, { ...base.terrain[1], from: 4500 }] })
    ).toContain('terrain-coverage');
  });

  it('requires the sector boss in slot four', () => {
    expect(rulesOf({ ...base, slot: 4 })).toContain('boss-slot');
  });

  it('requires at least three rescue pods', () => {
    expect(
      rulesOf({ ...base, ground: base.ground.filter(item => item.kind !== 'rescue-pod') })
    ).toContain('rescue-pods');
  });

  it('lets a rehearsal go without rescue pods', () => {
    const bare = { ...base, ground: base.ground.filter(item => item.kind !== 'rescue-pod') };
    expect(rulesOf({ ...bare, practice: true })).not.toContain('rescue-pods');
  });

  it('rejects a track that takes too long', () => {
    expect(rulesOf({ ...base, track: { ...base.track, speed: 20 } })).toContain('duration');
  });

  it('rejects a level without lives', () => {
    expect(rulesOf({ ...base, lives: 0 })).toContain('lives');
  });

  it('rejects homing missiles that never home', () => {
    expect(rulesOf({ ...base, homingSeconds: 0 })).toContain('homing');
  });

  it('rejects a special drop chance that is not a probability', () => {
    expect(rulesOf({ ...base, specialDropChance: 1.5 })).toContain('drops');
  });

  it('rejects a negative number of charges handed out by the level', () => {
    expect(rulesOf({ ...base, specialCharges: { shield: -1, missiles: 0, ring: 0 } })).toContain(
      'charges'
    );
  });

  it('rejects a missiles special that launches no missiles', () => {
    expect(rulesOf({ ...base, salvoMissiles: 0 })).toContain('salvo');
  });

  it('rejects a window wider than the world', () => {
    expect(rulesOf({ ...base, field: { width: 300 } })).toContain('view');
  });
});
