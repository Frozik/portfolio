import {
  barrel,
  box,
  ellipse,
  LIVERY,
  type Materials,
  mirrored,
  missile,
  polygon,
  rivets,
  solid,
  stripe,
} from './metal-art';
import { glowDot, PALETTE, TAU } from './neon';

/** Turns per second of the flak head's barrel cross on top of its aim. */
export const FLAK_SPIN = 0.8;

const LIGHT_DOME = ellipse(0, 0, 8, 8);
const HEAVY_HEAD = mirrored([
  [0, 12],
  [9, 9],
  [12, -2],
  [8, -11],
  [0, -12],
]);

/** Paints a gun head at rest, barrels down the screen; the renderer turns it to its aim. */
export type TurretPainter = (ctx: CanvasRenderingContext2D, materials: Materials) => void;

/** The belt's gun heads, the first the player meets. */
export const BELT_TURRET_HEADS = {
  light: (ctx, materials) => {
    barrel(ctx, 0, 4, 3.2, 14);
    solid(ctx, materials, LIGHT_DOME, { offset: 20 });
    stripe(ctx, LIGHT_DOME, [0, -9], [0, 9], 2.4);
  },
  twin: (ctx, materials) => {
    barrel(ctx, -4, 6, 3, 15);
    barrel(ctx, 4, 6, 3, 15);
    solid(ctx, materials, box(-9, -8, 18, 16, 4), { color: LIVERY.armour, offset: 21 });
    rivets(ctx, [
      [-6, -5],
      [6, -5],
      [-6, 5],
      [6, 5],
    ]);
  },
  laser: (ctx, materials) => {
    barrel(ctx, 0, 4, 2.6, 20);
    for (const y of [10, 16, 22]) {
      solid(ctx, materials, box(-3, y - 1, 6, 2, 1), {
        material: 'tread',
        color: LIVERY.steel,
        tile: 10,
      });
    }
    solid(ctx, materials, ellipse(0, 0, 8, 8), { color: LIVERY.armour, offset: 22 });
    glowDot(ctx, 0, 0, 5, PALETTE.ion);
  },
  missile: (ctx, materials) => {
    solid(ctx, materials, box(-11, -9, 22, 18, 3), { color: LIVERY.armour, offset: 23 });
    for (const x of [-5, 5]) {
      for (const y of [-3.5, 3.5]) {
        ctx.beginPath();
        ctx.arc(x, y, 2.8, 0, TAU);
        ctx.fillStyle = '#0d0f12';
        ctx.fill();
        missile(ctx, x, y + 1, 0.45);
      }
    }
  },
  flak: (ctx, materials) => {
    for (let index = 0; index < 4; index++) {
      ctx.save();
      ctx.rotate((index * TAU) / 4);
      barrel(ctx, 0, 4, 2.6, 8);
      ctx.restore();
    }
    solid(ctx, materials, polygon(7, 8, Math.PI / 8), { offset: 24 });
  },
  heavy: (ctx, materials) => {
    barrel(ctx, 0, 6, 5, 22);
    solid(ctx, materials, box(-4.5, 26, 9, 4, 1), {
      material: 'tread',
      color: '#5d636a',
      tile: 12,
    });
    solid(ctx, materials, HEAVY_HEAD, { color: LIVERY.armour, offset: 25 });
    stripe(ctx, HEAVY_HEAD, [3, -10], [3, 10], 1.6);
    rivets(ctx, [
      [-7, -6],
      [7, -6],
      [-8, 4],
      [8, 4],
    ]);
  },
} as const satisfies Record<string, TurretPainter>;
