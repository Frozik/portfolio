import { describe, expect, it } from 'vitest';

import { createSolvedPuzzlesStorage } from './solved-puzzles-storage';

const STORAGE_KEY = 'stereometry:solved';

function createMemoryStorage(initialValue?: string): Storage {
  const entries = new Map<string, string>();

  if (initialValue !== undefined) {
    entries.set(STORAGE_KEY, initialValue);
  }

  return {
    get length(): number {
      return entries.size;
    },
    clear: () => entries.clear(),
    getItem: (key: string) => entries.get(key) ?? null,
    key: (index: number) => [...entries.keys()][index] ?? null,
    removeItem: (key: string) => void entries.delete(key),
    setItem: (key: string, value: string) => void entries.set(key, value),
  };
}

describe('createSolvedPuzzlesStorage', () => {
  it('knows of no solved puzzle on a first visit', () => {
    expect(createSolvedPuzzlesStorage(createMemoryStorage()).read().size).toBe(0);
  });

  it('remembers the solved puzzles across instances', () => {
    const storage = createMemoryStorage();
    createSolvedPuzzlesStorage(storage).write(new Set(['puzzle_2', 'puzzle_5']));

    expect([...createSolvedPuzzlesStorage(storage).read()]).toEqual(['puzzle_2', 'puzzle_5']);
  });

  it('ignores an entry it never wrote', () => {
    expect(createSolvedPuzzlesStorage(createMemoryStorage('{oops')).read().size).toBe(0);
    expect(createSolvedPuzzlesStorage(createMemoryStorage('[1, 2]')).read().size).toBe(0);
  });
});
