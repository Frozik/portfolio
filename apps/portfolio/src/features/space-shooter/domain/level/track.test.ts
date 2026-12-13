import { describe, expect, it } from 'vitest';

import { fieldSpanAt, fieldWidthAt, themeAt, timeAtDistance, trackSpeedAt } from './track';

describe('track', () => {
  it('covers a constant-speed track in length over speed', () => {
    expect(timeAtDistance({ length: 7200, speed: 40 }, 7200)).toBeCloseTo(180, 5);
  });

  it('ramps the speed linearly between set points', () => {
    const track = { length: 2000, speed: 40, speedChanges: [{ at: 1000, speed: 80, over: 400 }] };
    expect(trackSpeedAt(track, 900)).toBe(40);
    expect(trackSpeedAt(track, 1200)).toBeCloseTo(60);
    expect(trackSpeedAt(track, 1600)).toBe(80);
  });

  it('narrows the world symmetrically about its centre line', () => {
    const field = { width: 540, widthChanges: [{ at: 1000, width: 360, over: 200 }] };
    expect(fieldWidthAt(field, 500)).toBe(540);
    expect(fieldSpanAt(field, 1500)).toEqual([90, 450]);
  });

  it('names the terrain theme under a point of the track', () => {
    const terrain = [
      { from: 0, to: 1000, theme: 'asteroid-belt' as const },
      { from: 1000, to: 2000, theme: 'mining-outpost' as const },
    ];
    expect(themeAt(terrain, 999)).toBe('asteroid-belt');
    expect(themeAt(terrain, 1000)).toBe('mining-outpost');
  });

  it('extends the first theme before the start and the last one past the end', () => {
    const terrain = [
      { from: 0, to: 1000, theme: 'asteroid-belt' as const },
      { from: 1000, to: 2000, theme: 'mining-outpost' as const },
    ];
    expect(themeAt(terrain, -300)).toBe('asteroid-belt');
    expect(themeAt(terrain, 2500)).toBe('mining-outpost');
  });
});
