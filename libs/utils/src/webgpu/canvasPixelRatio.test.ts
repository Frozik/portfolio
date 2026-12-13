import { canvasPixelRatio } from './canvasPixelRatio';

describe('canvasPixelRatio', () => {
  it('follows the measured canvas box when it disagrees with the window ratio', () => {
    expect(canvasPixelRatio(880, 440, 3)).toBe(2);
  });

  it('falls back to the window ratio for a canvas with no width yet', () => {
    expect(canvasPixelRatio(0, 0, 3)).toBe(3);
  });
});
