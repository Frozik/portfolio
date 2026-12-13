import { damagePlayer, PLAYER_HIT_RADIUS, stunPlayer } from './player';
import type { EnemyWave, World } from './world';

/** Whether a direction from where the wave started falls within its arc. */
function isWithinArc(wave: EnemyWave, dx: number, dy: number): boolean {
  const angle = Math.atan2(dx, dy);
  const off = Math.atan2(Math.sin(angle - wave.angle), Math.cos(angle - wave.angle));
  return Math.abs(off) < wave.arcHalf;
}

/** Spreads the waves, lets each strike the ship once as its front sweeps over it, fades the spent. */
export function resolveEnemyWaves(world: World, dt: number): void {
  const { player } = world;
  for (const wave of world.enemyWaves) {
    wave.radius += wave.speed * dt;
    if (wave.struck || wave.radius <= 0) {
      continue;
    }
    const dx = player.x - wave.x;
    const dy = player.y - wave.y;
    const onFront = Math.abs(Math.hypot(dx, dy) - wave.radius) < wave.width / 2 + PLAYER_HIT_RADIUS;
    if (onFront && isWithinArc(wave, dx, dy)) {
      wave.struck = true;
      stunPlayer(world, wave.stun);
      damagePlayer(world, wave.damage);
    }
  }
  world.enemyWaves = world.enemyWaves.filter(wave => wave.radius < wave.reach);
}
