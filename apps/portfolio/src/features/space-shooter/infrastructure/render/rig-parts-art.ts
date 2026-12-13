import type { Path } from './metal-art';
import { TAU } from './neon';
import type { Flame } from './rigs/rig';

/** Rotors are baked at this radius and scaled to their own. */
export const ROTOR_RADIUS = 24;
/** A plume is baked this long and this wide, nozzle at the top, and stretched to its own size. */
export const PLUME = { length: 10, width: 3 } as const;

const FLAME_COLORS: Readonly<Record<Flame, readonly [body: string, tail: string]>> = {
  hot: ['rgba(255,170,70,0.8)', 'rgba(255,90,30,0)'],
  ion: ['rgba(190,150,255,0.85)', 'rgba(120,80,255,0)'],
  cold: ['rgba(140,220,255,0.85)', 'rgba(60,140,255,0)'],
};

/** An engine plume pointing down: white at the nozzle, then the burn's colour, fading out. */
export function paintPlume(flame: Flame) {
  return (ctx: CanvasRenderingContext2D): void => {
    const top = -PLUME.length / 2;
    const burn = ctx.createLinearGradient(0, top, 0, top + PLUME.length);
    const [body, tail] = FLAME_COLORS[flame];
    burn.addColorStop(0, 'rgba(255,255,240,0.95)');
    burn.addColorStop(0.25, body);
    burn.addColorStop(1, tail);
    ctx.fillStyle = burn;
    ctx.beginPath();
    ctx.moveTo(-PLUME.width / 2, top);
    ctx.quadraticCurveTo(0, top + PLUME.length * 1.2, PLUME.width / 2, top);
    ctx.closePath();
    ctx.fill();
  };
}

/** A spinning rotor seen from above: a faint disc, blades with a motion-blur wake, the hub. */
export function paintRotor(blades: number) {
  return (ctx: CanvasRenderingContext2D): void => {
    const radius = ROTOR_RADIUS;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fillStyle = 'rgba(18,20,24,0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 0.6;
    ctx.stroke();
    for (let index = 0; index < blades; index++) {
      ctx.save();
      ctx.rotate((index * TAU) / blades);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, -Math.PI / 2, -Math.PI / 2 + 0.55);
      ctx.closePath();
      ctx.fillStyle = 'rgba(18,20,24,0.28)';
      ctx.fill();
      ctx.fillStyle = 'rgba(28,30,34,0.85)';
      ctx.fillRect(-1, -radius, 2, radius);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(-1, -radius, 0.7, radius);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 2.6, 0, TAU);
    ctx.fillStyle = '#5d636a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.stroke();
  };
}

/** The soft shadow of a flying craft, from its outline. */
export function paintShadow(silhouette: Path) {
  return (ctx: CanvasRenderingContext2D): void => {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (const [dx, dy] of [
      [0, 0],
      [-1.5, 0],
      [1.5, 0],
      [0, -1.5],
      [0, 1.5],
      [-1, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
    ] as const) {
      ctx.save();
      ctx.translate(dx, dy);
      silhouette(ctx);
      ctx.fill();
      ctx.restore();
    }
  };
}
