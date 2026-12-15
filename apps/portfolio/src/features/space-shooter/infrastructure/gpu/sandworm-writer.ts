import type { World } from '../../domain/sim/world';
import { rgbOf } from './color';
import type { InstanceWriter } from './instance-writer';
import type { Looks } from './looks';
import { type Sandworm, sandwormHead, sandwormPresence } from './sandworm-motion';

const HAZE = '#e3a873';
const SPECK = rgbOf('#f0c08e');
/**
 * The plume of sand over a worm: a puff rises at its head every `life / count` seconds, then hangs
 * where it rose, spreading and thinning until it is gone.
 */
const PLUME = {
  count: 22,
  life: 3,
  radius: [5, 22],
  spread: 14,
  alpha: 0.26,
  specks: 2,
} as const;
const GOLDEN_TURN = 2.399963;

function puff(
  instances: InstanceWriter,
  looks: Looks,
  world: World,
  worm: Sandworm,
  index: number,
  presence: number
): void {
  const clock = worm.age + (index / PLUME.count) * PLUME.life;
  const generation = Math.floor(clock / PLUME.life);
  const age = clock - generation * PLUME.life;
  if (worm.age - age < 0) {
    return;
  }
  const born = sandwormHead(worm, world.scroll, worm.age - age);
  const share = age / PLUME.life;
  const turn = (generation * PLUME.count + index) * GOLDEN_TURN;
  const drift = PLUME.spread * Math.sqrt(share);
  const x = born.x + Math.sin(turn) * drift;
  const y = born.y + Math.cos(turn) * drift;
  const [smallest, largest] = PLUME.radius;
  const fade = (1 - share) ** 1.5 * presence;
  instances.stamp(looks.blot(HAZE), x, y, {
    scale: looks.glowScale(smallest + (largest - smallest) * share),
    alpha: PLUME.alpha * fade,
  });
  for (let speck = 0; speck < PLUME.specks; speck++) {
    const angle = turn + speck * GOLDEN_TURN;
    const reach = drift * 1.8 + speck * 2;
    instances.dot(x + Math.sin(angle) * reach, y + Math.cos(angle) * reach, 1.2, SPECK, fade);
  }
}

/** The plume of sand trailing from each buried worm's head; the terrain pass raises the dunes over it. */
export function writeSandwormPlumes(
  instances: InstanceWriter,
  looks: Looks,
  world: World,
  worms: readonly Sandworm[]
): void {
  instances.setBlend('alpha');
  for (const worm of worms) {
    const presence = sandwormPresence(worm);
    for (let index = 0; index < PLUME.count; index++) {
      puff(instances, looks, world, worm, index, presence);
    }
  }
}
