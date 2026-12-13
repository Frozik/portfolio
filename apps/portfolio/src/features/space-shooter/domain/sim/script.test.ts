import { describe, expect, it } from 'vitest';

import { LEVEL_S1_L1 } from '../campaign/sector-1/level-1';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import type { LevelDefinition } from '../level/level-definition';
import { createWorld } from './create-world';
import { stepWorld } from './step';
import type { PlayerInput } from './world';

const TICK = 1 / 60;
const idle: PlayerInput = { moveX: 0, moveY: 0, special: undefined };

describe('wave triggers on ground objects', () => {
  it('launches a wave once its ground object has scrolled away alive', () => {
    const level: LevelDefinition = {
      ...LEVEL_S1_L1,
      waves: [
        {
          id: 'after-twin-gun',
          trigger: { after: 'twin-gun', when: 'gone', delay: 0 },
          enemy: 'drone',
          count: 1,
          formation: { type: 'single' },
        },
      ],
      ground: LEVEL_S1_L1.ground.map(item =>
        item.kind === 'turret' && item.at === 2600 ? { ...item, id: 'twin-gun' } : item
      ),
    };
    const world = createWorld(level, deriveLoadout(NEW_PILOT));
    world.player.invulnerable = 1e9;
    world.scroll = 2600 - 50;
    for (let tick = 0; tick < 60 * 25 && !world.waves.has('after-twin-gun'); tick++) {
      for (const unit of world.ground) {
        unit.hp = Number.POSITIVE_INFINITY;
      }
      world.playerShots = [];
      stepWorld(world, idle, TICK);
    }
    expect(world.waves.has('after-twin-gun')).toBe(true);
  });
});
