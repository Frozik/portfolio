import { describe, expect, it } from 'vitest';

import { fitViewport } from './viewport';

describe('fitViewport', () => {
  it('keeps the window proportion and centres it on a wide canvas', () => {
    const viewport = fitViewport(2000, 1280, 360, 640);
    expect(viewport.height).toBe(1280);
    expect(viewport.width).toBe(720);
    expect(viewport.x).toBe(640);
    expect(viewport.y).toBe(0);
  });

  it('fills the width of a tall canvas and centres the window vertically', () => {
    const viewport = fitViewport(720, 2000, 360, 640);
    expect(viewport.width).toBe(720);
    expect(viewport.height).toBe(1280);
    expect(viewport.y).toBe(360);
  });
});
