import { describe, expect, it } from 'vitest';

import { beamTint, shotTint } from './elements';

describe('sector elements', () => {
  it('turns plain shots and beams the colour of the sector', () => {
    expect(shotTint('orb', 'frost')).toBe('frost');
    expect(beamTint('laser', 'frost')).toBe('cryo');
    expect(beamTint('rail', 'fire')).toBe('flame');
  });

  it('keeps the colour of shots that carry an effect of their own, so frost still looks like frost', () => {
    expect(shotTint('frost-bolt', 'fire')).toBe('frost');
  });

  it('leaves guns as they are where the element has no colour of its own', () => {
    expect(shotTint('orb', 'kinetic')).toBe(shotTint('orb', undefined));
    expect(beamTint('rail', 'laser')).toBe('rail');
  });
});
