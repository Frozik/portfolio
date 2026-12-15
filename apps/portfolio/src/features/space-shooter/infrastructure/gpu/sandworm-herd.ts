import { createRandom } from '@frozik/utils/math/random';
import { isNil } from 'lodash-es';

import { SANDY_THEMES } from '../../domain/content/terrain-themes';
import { footprintOf } from '../../domain/level/footprint';
import { fieldSpanAt, themeAt } from '../../domain/level/track';
import type { World } from '../../domain/sim/world';
import {
  type GroundObstacle,
  SANDWORM,
  type Sandworm,
  sandwormKeepsClear,
} from './sandworm-motion';

const HERD = {
  /** Track distance between two worms, and before the first. */
  spacing: [1400, 2600],
  firstAfter: [500, 1200],
  /** A worm shows somewhere in this share of the window's height, from the top. */
  showsWithin: [0.08, 0.45],
  edge: 40,
  /** Ways tried for a worm before it stays down this time. */
  tries: 12,
} as const;
const HERD_SEED = 'sandworms';

const between = (random: () => number, [low, high]: readonly [number, number]): number =>
  low + random() * (high - low);

/**
 * The worms living under sandy ground. They are scenery only: the sortie never sees them, so they
 * keep their own dice and leave the game's untouched; they stay away while a boss is fighting.
 */
export class SandwormHerd {
  private worms: Sandworm[] = [];
  private world: World | undefined;
  private obstacles: readonly GroundObstacle[] = [];
  private nextAt = 0;
  private random = createRandom(HERD_SEED);

  get all(): readonly Sandworm[] {
    return this.worms;
  }

  update(world: World, dt: number): void {
    if (world !== this.world) {
      this.meet(world);
    }
    for (const worm of this.worms) {
      worm.age += dt;
    }
    this.worms = this.worms.filter(worm => worm.age < worm.lifeSeconds);
    if (world.scroll < this.nextAt) {
      return;
    }
    this.nextAt = world.scroll + between(this.roll, HERD.spacing);
    const theme = themeAt(world.level.terrain, world.scroll);
    if (isNil(world.boss) && !isNil(theme) && SANDY_THEMES.includes(theme)) {
      this.release(world);
    }
  }

  private readonly roll = (): number => this.random.next();

  private meet(world: World): void {
    this.world = world;
    this.worms = [];
    this.obstacles = world.level.ground.map(item => ({
      x: item.x,
      at: item.at,
      radius: footprintOf(item),
    }));
    this.random = createRandom(`${HERD_SEED}:${world.level.seed}`);
    this.nextAt = world.scroll + between(this.roll, HERD.firstAfter);
  }

  /** Picks a way that keeps clear of everything standing on the ground; with none, it stays down. */
  private release(world: World): void {
    const { level } = world;
    const [left, right] = fieldSpanAt(level.field, world.scroll);
    for (let attempt = 0; attempt < HERD.tries; attempt++) {
      const worm: Sandworm = {
        x: left + HERD.edge + this.roll() * (right - left - HERD.edge * 2),
        at: world.scroll - level.view.height * between(this.roll, HERD.showsWithin),
        heading: this.roll() * Math.PI * 2,
        lifeSeconds: between(this.roll, SANDWORM.lifeSeconds),
        age: 0,
      };
      if (sandwormKeepsClear(worm, this.obstacles)) {
        this.worms.push(worm);
        return;
      }
    }
  }
}
