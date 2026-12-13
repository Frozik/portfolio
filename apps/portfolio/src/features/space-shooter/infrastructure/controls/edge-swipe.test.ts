import { describe, expect, it } from 'vitest';

import { EdgeSwipe } from './edge-swipe';

const SURFACE = { left: 100, top: 0, right: 460, bottom: 640 } as const;

describe('edge swipes', () => {
  it('open the specials when a finger slides in from the left edge', () => {
    const swipe = new EdgeSwipe();
    expect(swipe.start(SURFACE.left + 6, 500, SURFACE)).toBe(true);
    expect(swipe.move(SURFACE.left + 20, 500)).toBeUndefined();
    expect(swipe.move(SURFACE.left + 60, 505)).toBe('specials');
  });

  it('open the weapons when a finger slides up from the bottom edge', () => {
    const swipe = new EdgeSwipe();
    expect(swipe.start(280, SURFACE.bottom - 8, SURFACE)).toBe(true);
    expect(swipe.move(282, SURFACE.bottom - 60)).toBe('weapons');
  });

  it('leave a touch in the middle of the screen to steering', () => {
    const swipe = new EdgeSwipe();
    expect(swipe.start(280, 300, SURFACE)).toBe(false);
  });

  it('open nothing when the finger slides along the edge instead of away from it', () => {
    const swipe = new EdgeSwipe();
    swipe.start(SURFACE.left + 6, 500, SURFACE);
    expect(swipe.move(SURFACE.left + 8, 420)).toBeUndefined();
  });

  it('answer once per swipe', () => {
    const swipe = new EdgeSwipe();
    swipe.start(SURFACE.left + 6, 500, SURFACE);
    expect(swipe.move(SURFACE.left + 60, 500)).toBe('specials');
    expect(swipe.move(SURFACE.left + 90, 500)).toBeUndefined();
  });
});
