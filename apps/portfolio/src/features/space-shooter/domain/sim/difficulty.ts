import { isNil } from 'lodash-es';

import type { Difficulty } from '../units';

/** The campaign runs on Normal for now: content marked for harder modes stays out. */
export function isActiveOnNormal(item: { readonly minDifficulty?: Difficulty }): boolean {
  return isNil(item.minDifficulty) || item.minDifficulty === 'normal';
}
