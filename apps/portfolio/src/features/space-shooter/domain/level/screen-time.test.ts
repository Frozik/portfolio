import { describe, expect, it } from 'vitest';

import { MOVEMENTS, type MovementId } from '../content/movements';
import { screenSeconds, screenToughness } from './screen-time';

const VIEW = { width: 360, height: 640 };

describe('health by time on screen', () => {
  it('makes a ship crossing the window quickly weaker than one that drifts down all of it', () => {
    const diver = screenToughness({ id: 'dive-at-player', speed: 3 }, VIEW);
    const drifter = screenToughness({ id: 'slow-descent' }, VIEW);
    expect(diver).toBeLessThan(1);
    expect(drifter).toBeGreaterThan(1);
  });

  it('counts a sped-up movement as a shorter stay', () => {
    expect(screenSeconds({ id: 'swoop-left', speed: 2 }, VIEW)).toBeCloseTo(
      screenSeconds({ id: 'swoop-left' }, VIEW) / 2
    );
  });

  it('keeps the scaling within bounds however quick or slow the ship', () => {
    expect(screenToughness({ id: 'dive-at-player', speed: 100 }, VIEW)).toBeGreaterThan(0.3);
    expect(screenToughness({ id: 'slow-descent', speed: 0.01 }, VIEW)).toBeLessThan(2);
  });

  it('keeps every catalogue movement in the window for about ten seconds or more', () => {
    const brief = (Object.keys(MOVEMENTS) as MovementId[]).filter(
      id => screenSeconds({ id }, VIEW) < 9.9
    );
    expect(brief).toEqual([]);
  });
});
