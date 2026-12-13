import { parseJson } from '@frozik/utils/parseJson';
import type { IValueCodec } from '@frozik/utils/storage/valueStorage';
import { createValueStorage } from '@frozik/utils/storage/valueStorage';
import { isString } from 'lodash-es';

import type { ISolvedPuzzlesStorage } from '../domain/ports/solved-puzzles-storage';

const SOLVED_PUZZLES_STORAGE_KEY = 'stereometry:solved';

const SOLVED_PUZZLES_CODEC: IValueCodec<ReadonlySet<string>> = {
  fallback: new Set(),
  parse: raw => {
    const parsed = parseJson<unknown>(raw);

    return Array.isArray(parsed) && parsed.every(isString) ? new Set(parsed) : undefined;
  },
  serialize: puzzleIds => JSON.stringify([...puzzleIds]),
};

export function createSolvedPuzzlesStorage(storage: Storage = localStorage): ISolvedPuzzlesStorage {
  return createValueStorage(SOLVED_PUZZLES_STORAGE_KEY, SOLVED_PUZZLES_CODEC, storage);
}
