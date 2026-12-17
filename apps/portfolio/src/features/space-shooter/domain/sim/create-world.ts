import { createRandom } from '@frozik/utils/math/random';

import type { Loadout } from '../hangar/loadout';
import type { LevelDefinition } from '../level/level-definition';
import { isActiveOnNormal } from './difficulty';
import type { World } from './world';

const PLAYER_START_SHARE = 0.8;

export function createWorld(level: LevelDefinition, loadout: Loadout): World {
  const x = level.field.width / 2;
  const y = level.view.height * PLAYER_START_SHARE;
  return {
    level,
    loadout,
    random: createRandom(level.seed),
    time: 0,
    scroll: 0,
    cameraX: x - level.view.width / 2,
    sight: { top: 0, bottom: level.view.height },
    status: 'playing',
    nextId: 1,
    player: {
      x,
      y,
      targetX: x,
      targetY: y,
      hull: loadout.hull,
      barrier: loadout.barrier,
      invulnerable: 0,
      hitFlash: 0,
      lives: level.lives,
      fireCooldown: 0,
      weapon: loadout.front.kind,
      boostLevels: 0,
      boostTime: 0,
      boostPeak: 0,
      charges: {
        shield: { level: level.specialCharges.shield, bought: loadout.charges.shield },
        missiles: { level: level.specialCharges.missiles, bought: loadout.charges.missiles },
        ring: { level: level.specialCharges.ring, bought: loadout.charges.ring },
      },
      shieldTime: 0,
      stunned: 0,
      chilled: 0,
      magnetTime: 0,
    },
    air: [],
    ground: [],
    asteroids: [],
    enemyShots: [],
    enemyBeams: [],
    scars: [],
    enemyWaves: [],
    playerShots: [],
    pickups: [],
    boss: undefined,
    bossDefeatedAt: undefined,
    waves: new Map(),
    triggerReadyAt: new Map(),
    scheduled: [],
    spawnedGround: new Set(),
    departedGround: new Map(),
    firedEvents: new Set(),
    spawnedHazards: new Set(),
    spawnedPickups: new Set(),
    nextFieldAsteroid: new Map(),
    bossArrived: false,
    stats: {
      enemiesTotal: 0,
      enemiesKilled: 0,
      podsTotal: level.ground.filter(item => item.kind === 'rescue-pod' && isActiveOnNormal(item))
        .length,
      podsRescued: 0,
      hullDamaged: false,
      credits: 0,
      secretFound: false,
      cheated: false,
    },
    events: [],
  };
}
