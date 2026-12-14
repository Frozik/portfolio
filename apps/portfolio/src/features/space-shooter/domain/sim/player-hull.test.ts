import { describe, expect, it } from 'vitest';

import type { ProjectileBody } from '../content/projectile-body';
import { shotHitsHull } from './player-hull';

const ORB: ProjectileBody = { front: 0, back: 0, radius: 4 };
const NEEDLE: ProjectileBody = { front: 7, back: 7, radius: 3 };

describe('a shot against the ship hull', () => {
  it('hits the nose, the wing tip and the tail, not only the centre', () => {
    expect(shotHitsHull(0, -26, 0, 100, ORB)).toBe(true);
    expect(shotHitsHull(18, 14, 0, 100, ORB)).toBe(true);
    expect(shotHitsHull(0, 17, 0, -100, ORB)).toBe(true);
  });

  it('misses in the notch between the nose and the wing', () => {
    expect(shotHitsHull(12, -6, 0, 100, ORB)).toBe(false);
  });

  it('lets a round shot beside the nose pass that a needle along the same line catches', () => {
    expect(shotHitsHull(6, -18, 0, 100, { ...ORB, radius: 3 })).toBe(false);
    expect(shotHitsHull(6, -18, 0, 100, NEEDLE)).toBe(true);
  });

  it('turns a long shot with its line of flight', () => {
    expect(shotHitsHull(0, -33, 0, 100, NEEDLE)).toBe(true);
    expect(shotHitsHull(0, -33, 100, 0, NEEDLE)).toBe(false);
  });
});
