import { describe, expect, it } from 'vitest';

import { sectorMedals } from './sector-medals';

const sector = [{ id: 'S2-L1' }, { id: 'S2-L2' }, { id: 'S2-L3' }] as const;

describe('sector medals', () => {
  it('are the medals every level of the sector has won', () => {
    const records = {
      'S2-L1': { cleared: true, medals: ['kills-all', 'no-damage'] },
      'S2-L2': { cleared: true, medals: ['no-damage', 'kills-all', 'rescue-all'] },
      'S2-L3': { cleared: true, medals: ['kills-all'] },
    } as const;
    expect(sectorMedals(records, sector)).toEqual(['kills-all']);
  });

  it('are none while a level of the sector has not been flown', () => {
    const records = {
      'S2-L1': { cleared: true, medals: ['kills-all'] },
      'S2-L2': { cleared: true, medals: ['kills-all'] },
    } as const;
    expect(sectorMedals(records, sector)).toEqual([]);
  });
});
