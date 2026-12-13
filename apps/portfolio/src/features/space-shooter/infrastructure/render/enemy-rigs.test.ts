import { describe, expect, it } from 'vitest';

import { ENEMIES } from '../../domain/content/enemies';
import { rigOf } from './enemy-rigs';

describe('enemy rigs', () => {
  it('gives every ship in the catalogue a look of its own, not the drone it would fall back to', () => {
    const fallback = rigOf('drone');
    const borrowed = Object.keys(ENEMIES).filter(id => id !== 'drone' && rigOf(id) === fallback);
    expect(borrowed).toEqual([]);
  });
});
