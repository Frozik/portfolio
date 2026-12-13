import { assertNever } from '@frozik/utils/assert/assertNever';

import { isBossVisible, isPartPresent } from './boss';
import type { BeamOwner, World } from './world';

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Where a beam's gun stands now, or nothing once it is gone from the fight. */
export function mountOf(world: World, owner: BeamOwner): Point | undefined {
  switch (owner.kind) {
    case 'unit':
      return [...world.air, ...world.ground].find(unit => unit.id === owner.id && unit.alive);
    case 'boss-part': {
      const { boss } = world;
      if (!boss || boss.defeated || !isBossVisible(boss)) {
        return undefined;
      }
      const part = boss.parts.find(candidate => candidate.partId === owner.partId);
      return part && isPartPresent(boss, part) ? part : undefined;
    }
    default:
      return assertNever(owner);
  }
}
