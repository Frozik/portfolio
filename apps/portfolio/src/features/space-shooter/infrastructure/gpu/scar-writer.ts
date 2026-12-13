import type { ScarKind } from '../../domain/content/elements';
import { SCAR_RADIUS, SCAR_SECONDS } from '../../domain/sim/scars';
import type { World } from '../../domain/sim/world';
import type { InstanceWriter } from './instance-writer';
import type { Looks } from './looks';

interface ScarLook {
  readonly color: string;
  /** Dark marks sink into the ground; bright ones glow over it. */
  readonly blend: 'alpha' | 'add';
  readonly alpha: number;
}

const SCAR_LOOK: Readonly<Record<ScarKind, ScarLook>> = {
  scorch: { color: '#1c1410', blend: 'alpha', alpha: 0.35 },
  frost: { color: '#d8f8ff', blend: 'alpha', alpha: 0.35 },
  slag: { color: '#ff8a3a', blend: 'add', alpha: 0.3 },
  fire: { color: '#ff5a1a', blend: 'add', alpha: 0.35 },
  acid: { color: '#8cff3a', blend: 'add', alpha: 0.22 },
};

/** Marks fade in their last second, so a scorched line does not wink out. */
const FADE_SECONDS = 1;

/** The marks beams leave on the ground, under everything that stands or flies over it. */
export function writeScars(instances: InstanceWriter, looks: Looks, world: World): void {
  for (const blend of ['alpha', 'add'] as const) {
    instances.setBlend(blend);
    for (const scar of world.scars) {
      const look = SCAR_LOOK[scar.kind];
      if (look.blend !== blend) {
        continue;
      }
      const fade = Math.min(1, (SCAR_SECONDS - scar.age) / FADE_SECONDS);
      instances.stamp(looks.blot(look.color), scar.x, scar.y, {
        scale: looks.glowScale(SCAR_RADIUS * 1.4),
        alpha: look.alpha * fade,
      });
    }
  }
  instances.setBlend('alpha');
}
