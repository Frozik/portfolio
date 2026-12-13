import { describe, expect, it } from 'vitest';

import { historyStep, screenParamOf } from './screen-history';

describe('screen history', () => {
  it('pushes an entry when leaving the map, so Back comes home to it', () => {
    expect(historyStep('map', 'hangar')).toBe('push');
    expect(historyStep('map', 'sortie')).toBe('push');
  });

  it('replaces the entry between screens away from the map, so one Back always reaches it', () => {
    expect(historyStep('sortie', 'results')).toBe('replace');
    expect(historyStep('results', 'sortie')).toBe('replace');
    expect(historyStep('results', 'hangar')).toBe('replace');
  });

  it('steps back through the history when the game returns to the map itself', () => {
    expect(historyStep('hangar', 'map')).toBe('back');
    expect(historyStep('sortie', 'map')).toBe('back');
  });

  it('leaves the history alone when the screen stays the same', () => {
    expect(historyStep('map', 'map')).toBe('none');
    expect(historyStep('sortie', 'sortie')).toBe('none');
  });

  it('names every screen but the map in the address', () => {
    expect(screenParamOf('map')).toBeUndefined();
    expect(screenParamOf('hangar')).toBe('hangar');
    expect(screenParamOf('results')).toBe('results');
  });
});
