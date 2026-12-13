import { describe, expect, it } from 'vitest';

import { armourBarOf } from './hud';

describe('armour bar', () => {
  it('splits the bar between hull and barrier by their capacities', () => {
    const bar = armourBarOf({ hull: 100, hullMax: 100, barrier: 40, barrierMax: 40 });
    expect(bar.hull).toBeCloseTo(100 / 140);
    expect(bar.barrier).toBeCloseTo(40 / 140);
  });

  it('spends the barrier first and leaves the hull whole', () => {
    const bar = armourBarOf({ hull: 100, hullMax: 100, barrier: 10, barrierMax: 40 });
    expect(bar.hull).toBeCloseTo(100 / 140);
    expect(bar.barrier).toBeCloseTo(10 / 140);
  });

  it('lets the barrier grow back to full length right after a worn hull', () => {
    const bar = armourBarOf({ hull: 60, hullMax: 100, barrier: 40, barrierMax: 40 });
    expect(bar.hull).toBeCloseTo(60 / 140);
    expect(bar.barrier).toBeCloseTo(40 / 140);
    expect(bar.hull + bar.barrier).toBeLessThan(1);
  });

  it('never draws a hull below empty', () => {
    const bar = armourBarOf({ hull: -5, hullMax: 100, barrier: 0, barrierMax: 40 });
    expect(bar.hull).toBe(0);
    expect(bar.barrier).toBe(0);
  });
});
