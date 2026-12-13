import { isNil } from 'lodash-es';

import type { BeamTint } from './fire-pattern-spec';
import type { ProjectileTint } from './projectile-spec';
import { PROJECTILES, type ProjectileId } from './projectiles';

/** What a beam leaves on the ground where it burned. */
export type ScarKind = 'scorch' | 'frost' | 'slag' | 'fire' | 'acid';

/** The stuff a sector's guns are made of: the colour of their shots, their beams and what beams leave. */
export type Element =
  | 'kinetic'
  | 'rust'
  | 'ion'
  | 'laser'
  | 'frost'
  | 'plasma'
  | 'fire'
  | 'acid'
  | 'void';

interface ElementSpec {
  /** Every beam turns this; the gun's own beam colour stays when absent. */
  readonly beam?: BeamTint;
  /** Every plain shot takes this colour; shots with an effect of their own keep theirs. */
  readonly shots?: ProjectileTint;
  /** In space there is no ground for a beam to mark. */
  readonly scar?: ScarKind;
}

export const ELEMENTS: Readonly<Record<Element, ElementSpec>> = {
  kinetic: { scar: 'scorch' },
  rust: { beam: 'red', shots: 'red', scar: 'scorch' },
  ion: { beam: 'ion', shots: 'ion' },
  laser: { scar: 'scorch' },
  frost: { beam: 'cryo', shots: 'frost', scar: 'frost' },
  plasma: { beam: 'torch', shots: 'amber', scar: 'slag' },
  fire: { beam: 'flame', shots: 'amber', scar: 'fire' },
  acid: { beam: 'acid', shots: 'green', scar: 'acid' },
  void: { beam: 'void', shots: 'violet' },
};

const hasOwnEffect = (projectile: ProjectileId): boolean => {
  const spec = PROJECTILES[projectile];
  return !isNil(spec.chill) || !isNil(spec.emp) || !isNil(spec.pull);
};

/** The colour a projectile flies in under a sector's element. */
export function shotTint(projectile: ProjectileId, element: Element | undefined): ProjectileTint {
  const own = PROJECTILES[projectile].tint;
  if (isNil(element) || hasOwnEffect(projectile)) {
    return own;
  }
  return ELEMENTS[element].shots ?? own;
}

/** The colour a beam burns in under a sector's element. */
export function beamTint(own: BeamTint | undefined, element: Element | undefined): BeamTint {
  return (isNil(element) ? undefined : ELEMENTS[element].beam) ?? own ?? 'laser';
}
