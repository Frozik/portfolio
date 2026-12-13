import { assertNever } from '@frozik/utils/assert/assertNever';

import type { SimEvent } from '../../domain/sim/world';
import { PALETTE, TAU } from '../render/neon';
import { rgbOf } from './color';
import type { InstanceWriter, Rgb } from './instance-writer';

const RING_THICKNESS = 1.2;
const SPARKS = {
  explosion: [rgbOf(PALETTE.enemy), rgbOf(PALETTE.elite), rgbOf('#ffffff')],
  debris: [rgbOf('#b3a395'), rgbOf('#8c8078'), rgbOf(PALETTE.gold)],
  hit: [rgbOf('#ffffff'), rgbOf(PALETTE.playerSoft)],
  pickup: [rgbOf(PALETTE.gold), rgbOf('#ffffff')],
} as const;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  readonly max: number;
  readonly size: number;
  readonly color: Rgb;
}

interface Ring {
  readonly x: number;
  readonly y: number;
  radius: number;
  readonly max: number;
  readonly color: Rgb;
}

const EXPLOSION = {
  small: { count: 14, speed: 90, ring: 18 },
  medium: { count: 24, speed: 130, ring: 34 },
  large: { count: 46, speed: 190, ring: 70 },
} as const;
const MAX_PARTICLES = 900;
const DRAG = 0.95;

/** Short-lived sparks, debris and shock rings raised from the simulation's events. */
export class Effects {
  private particles: Particle[] = [];
  private rings: Ring[] = [];

  absorb(events: readonly SimEvent[]): void {
    for (const event of events) {
      this.raise(event);
    }
    if (this.particles.length > MAX_PARTICLES) {
      this.particles.splice(0, this.particles.length - MAX_PARTICLES);
    }
  }

  /** Moves the sparks and rings on by `dt` and writes what is still alive, additively. */
  emit(instances: InstanceWriter, dt: number): void {
    instances.setBlend('add');
    for (const particle of this.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= DRAG;
      particle.vy *= DRAG;
      instances.dot(
        particle.x,
        particle.y,
        particle.size,
        particle.color,
        Math.max(0, particle.life / particle.max)
      );
    }
    for (const ring of this.rings) {
      ring.radius += ring.max * 3 * dt;
      instances.ring(
        ring.x,
        ring.y,
        ring.radius,
        RING_THICKNESS,
        ring.color,
        Math.max(0, 1 - ring.radius / ring.max)
      );
    }
    this.particles = this.particles.filter(particle => particle.life > 0);
    this.rings = this.rings.filter(ring => ring.radius < ring.max);
  }

  private burst(x: number, y: number, count: number, speed: number, colors: readonly Rgb[]): void {
    for (let index = 0; index < count; index++) {
      const angle = Math.random() * TAU;
      const velocity = (0.3 + Math.random() * 0.7) * speed;
      const max = 0.3 + Math.random() * 0.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: max,
        max,
        size: 1 + Math.random() * 1.6,
        color: colors[index % colors.length],
      });
    }
  }

  private raise(event: SimEvent): void {
    switch (event.kind) {
      case 'explosion': {
        const style = EXPLOSION[event.size];
        this.burst(event.x, event.y, style.count, style.speed, SPARKS.explosion);
        this.rings.push({
          x: event.x,
          y: event.y,
          radius: 2,
          max: style.ring,
          color: rgbOf(PALETTE.elite),
        });
        break;
      }
      case 'debris':
        this.burst(
          event.x,
          event.y,
          Math.round(Math.min(40, 3 + event.strength / 3)),
          15 + event.strength * 1.3,
          SPARKS.debris
        );
        break;
      case 'hit':
        this.burst(event.x, event.y, 3, 60, SPARKS.hit);
        break;
      case 'pickup':
        this.burst(event.x, event.y, 6, 50, SPARKS.pickup);
        break;
      case 'rescue':
        this.rings.push({ x: event.x, y: event.y, radius: 4, max: 40, color: rgbOf(PALETTE.heal) });
        break;
      case 'player-hit':
      case 'life-lost':
      case 'special':
      case 'hint':
      case 'warning':
      case 'boss-phase':
      case 'boss-defeated':
      case 'stunned':
      case 'player-fire':
      case 'enemy-fire':
        break;
      default:
        assertNever(event);
    }
  }
}
