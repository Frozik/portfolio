import { describe, expect, it } from 'vitest';

import { fitViewport } from './viewport';

describe('fitViewport', () => {
  it('keeps the window proportion and centres it on a wide canvas', () => {
    const viewport = fitViewport(2000, 1280, 360, 640);
    expect(viewport.height).toBe(1280);
    expect(viewport.width).toBe(720);
    expect(viewport.x).toBe(640);
    expect(viewport.y).toBe(0);
    expect(viewport.top).toBe(0);
    expect(viewport.worldHeight).toBe(640);
  });

  it('fills a tall canvas with the world above and below the window instead of bars', () => {
    const viewport = fitViewport(720, 2000, 360, 640);
    expect(viewport.width).toBe(720);
    expect(viewport.height).toBe(2000);
    expect(viewport.y).toBe(0);
    expect(viewport.worldHeight).toBe(1000);
    expect(viewport.top).toBe(-180);
  });
});
