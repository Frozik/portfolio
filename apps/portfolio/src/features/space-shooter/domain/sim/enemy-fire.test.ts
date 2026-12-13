import { describe, expect, it } from 'vitest';

import { createWeaponState, isCharging, stepWeapon, type ShotEmitter } from './enemy-fire';

function recorder(): { readonly emit: ShotEmitter; readonly angles: number[] } {
  const angles: number[] = [];
  return {
    angles,
    emit: {
      shot: (_tuning, _projectile, _x, _y, angle) => {
        angles.push(angle);
      },
      beam: (_tuning, _pattern, _x, _y, angle) => {
        angles.push(angle);
      },
      wave: (_tuning, _pattern, _x, _y, angle) => {
        angles.push(angle);
      },
    },
  };
}

const origin = { x: 100, y: 100, targetX: 200, targetY: 200 };
const TICK = 1 / 60;

function run(
  seconds: number,
  state: ReturnType<typeof createWeaponState>,
  emit: ShotEmitter
): void {
  for (let elapsed = 0; elapsed < seconds; elapsed += TICK) {
    stepWeapon(state, TICK, origin, emit);
  }
}

describe('enemy weapons', () => {
  it('holds fire until its delay passes, charging for the telegraph first', () => {
    const state = createWeaponState({ pattern: 'aimed-single', every: 2, delay: 1 });
    const { emit, angles } = recorder();
    run(0.7, state, emit);
    expect(angles).toEqual([]);
    expect(isCharging(state)).toBe(true);
    run(0.4, state, emit);
    expect(angles).toHaveLength(1);
  });

  it('aims at the player', () => {
    const state = createWeaponState({ pattern: 'aimed-single', every: 2, delay: 0 });
    const { emit, angles } = recorder();
    run(TICK, state, emit);
    expect(angles[0]).toBeCloseTo(Math.PI / 4);
  });

  it('plays a burst out over its interval', () => {
    const state = createWeaponState({ pattern: 'aimed-3', every: 5, delay: 0 });
    const { emit, angles } = recorder();
    run(0.5, state, emit);
    expect(angles).toHaveLength(3);
  });

  it('fires a whole ring in one volley', () => {
    const state = createWeaponState({ pattern: 'ring-12', every: 5, delay: 0 });
    const { emit, angles } = recorder();
    run(TICK, state, emit);
    expect(angles).toHaveLength(12);
  });
});
