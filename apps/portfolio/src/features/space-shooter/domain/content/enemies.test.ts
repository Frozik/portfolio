import { isNil } from 'lodash-es';
import { describe, expect, it } from 'vitest';

import { ENEMIES, isEnemyId } from './enemies';

describe('enemy catalogue', () => {
  it('breaks ships only into pieces the catalogue knows', () => {
    const pieces = Object.values(ENEMIES).flatMap(spec =>
      isNil(spec.splitsInto) ? [] : [spec.splitsInto.enemy]
    );
    expect(pieces.filter(enemy => !isEnemyId(enemy))).toEqual([]);
  });
});
