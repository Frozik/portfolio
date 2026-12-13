import { describe, expect, it } from 'vitest';

import { gameHistoryState, readGameHistoryEntry } from './game-history-entry';

describe('game history entry', () => {
  it('reads back the entry it wrote', () => {
    const entry = { session: 'a', depth: 3 };

    expect(readGameHistoryEntry(gameHistoryState(entry))).toEqual(entry);
  });

  it('finds nothing in state another page or an older build left behind', () => {
    expect(readGameHistoryEntry(null)).toBeUndefined();
    expect(readGameHistoryEntry({ usr: 1 })).toBeUndefined();
    expect(readGameHistoryEntry({ stereometryMove: { session: 'a' } })).toBeUndefined();
  });
});
