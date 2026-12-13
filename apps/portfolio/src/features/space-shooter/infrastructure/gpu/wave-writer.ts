import type { EnemyWave, World } from '../../domain/sim/world';
import { rgbOf } from './color';
import type { InstanceWriter } from './instance-writer';

const WAVE_TINT = rgbOf('#9fd8ff');
const WAVE_ALPHA = 0.85;
const TURN = Math.PI * 2;

/** The wave's arc as the ring draws it: shares of a turn clockwise from straight up. */
function arcOf(wave: EnemyWave): { readonly start: number; readonly sweep: number } {
  const middle = ((((Math.PI - wave.angle) / TURN) % 1) + 1) % 1;
  const half = wave.arcHalf / TURN;
  return { start: (middle - half + 1) % 1, sweep: half * 2 };
}

/** The pale blue fronts of the waves; the terrain pass bends the view under them. */
export function writeEnemyWaves(instances: InstanceWriter, world: World): void {
  instances.setBlend('add');
  for (const wave of world.enemyWaves) {
    if (wave.radius <= 0) {
      continue;
    }
    const { start, sweep } = arcOf(wave);
    const fade = WAVE_ALPHA * Math.sqrt(Math.max(0, 1 - wave.radius / wave.reach));
    instances.ring(wave.x, wave.y, wave.radius, wave.width / 2, WAVE_TINT, fade, sweep, start);
  }
  instances.setBlend('alpha');
}
