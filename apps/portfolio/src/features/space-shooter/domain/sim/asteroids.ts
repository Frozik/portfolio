import { isNil } from 'lodash-es';

import { trackSpeedAt } from '../level/track';
import type { World } from './world';

const RESTITUTION = 0.5;
const LEAVE_MARGIN = 80;

/** Free asteroids drift with the track, spin, and knock into each other, shedding debris. */
export function stepAsteroids(world: World, dt: number): void {
  const holding = !isNil(world.boss) && !world.boss.defeated;
  const scrollSpeed = holding ? 0 : trackSpeedAt(world.level.track, world.scroll);
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += (rock.vy + scrollSpeed) * dt;
    rock.rotation += rock.spin * dt;
    rock.hitFlash = Math.max(0, rock.hitFlash - dt);
  }
  const rocks = world.asteroids;
  for (let first = 0; first < rocks.length; first++) {
    for (let second = first + 1; second < rocks.length; second++) {
      const a = rocks[first];
      const b = rocks[second];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy);
      if (distance === 0 || distance >= a.radius + b.radius) {
        continue;
      }
      const nx = dx / distance;
      const ny = dy / distance;
      const inverseA = 1 / (a.radius * a.radius);
      const inverseB = 1 / (b.radius * b.radius);
      const overlap = a.radius + b.radius - distance;
      const share = inverseA + inverseB;
      a.x -= (nx * overlap * inverseA) / share;
      a.y -= (ny * overlap * inverseA) / share;
      b.x += (nx * overlap * inverseB) / share;
      b.y += (ny * overlap * inverseB) / share;
      const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (closing >= 0) {
        continue;
      }
      const impulse = (-(1 + RESTITUTION) * closing) / share;
      a.vx -= impulse * inverseA * nx;
      a.vy -= impulse * inverseA * ny;
      b.vx += impulse * inverseB * nx;
      b.vy += impulse * inverseB * ny;
      world.events.push({
        kind: 'debris',
        x: a.x + nx * a.radius,
        y: a.y + ny * a.radius,
        strength: -closing,
      });
    }
  }
  world.asteroids = rocks.filter(
    rock => rock.alive && rock.y < world.level.view.height + LEAVE_MARGIN
  );
}
