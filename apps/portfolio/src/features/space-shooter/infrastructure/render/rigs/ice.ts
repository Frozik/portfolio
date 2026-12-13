import {
  barrel,
  box,
  canopy,
  ellipse,
  LIVERY,
  mirrored,
  polygon,
  seam,
  solid,
  stripe,
} from '../metal-art';
import { glowStroke } from '../neon';
import { type CraftRig, NAV_RED } from './rig';

const FROST = '#bff4ff';
const ICE = '#a8d8ea';

/** A crystal facet: a pointed shard, outlined in frost. */
function crystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  turn: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.45, 0);
  ctx.lineTo(0, size * 0.8);
  ctx.lineTo(-size * 0.45, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(168,216,234,0.85)';
  ctx.fill();
  glowStroke(ctx, FROST, 0.8, 3);
  ctx.restore();
}

/** A shardling: a cluster of ice crystals round a small engine. */
export const shardling: CraftRig = {
  extent: 20,
  height: 16,
  silhouette: polygon(13, 6, 0),
  body: ctx => {
    crystal(ctx, -6, -2, 10, -0.5);
    crystal(ctx, 6, -2, 10, 0.5);
    crystal(ctx, 0, 4, 12, 0);
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: FROST, phase: 0 }],
  rotors: [],
};

/** A chip of a shardling. */
export const chip: CraftRig = {
  extent: 10,
  height: 14,
  silhouette: polygon(6, 4, 0),
  body: ctx => {
    crystal(ctx, 0, 0, 7, 0);
  },
  exhausts: [],
  lights: [],
  rotors: [],
};

const cryoHull = polygon(11, 8, Math.PI / 8);
/** A cryo drone: a squat frame round a glowing frost tank. */
export const cryo: CraftRig = {
  extent: 18,
  height: 24,
  silhouette: cryoHull,
  body: (ctx, materials) => {
    barrel(ctx, 0, 6, 3, 9);
    solid(ctx, materials, cryoHull, { color: '#8fa3b0', offset: 70 });
    solid(ctx, materials, ellipse(0, 0, 5, 5), { color: ICE, offset: 71, light: 1.3 });
  },
  exhausts: [{ x: 0, y: -10, length: -8, width: 2.6, flame: 'cold' }],
  lights: [{ x: 0, y: 0, color: FROST, phase: 0 }],
  rotors: [],
};

const guardHull = mirrored([
  [0, 20],
  [16, 14],
  [20, -4],
  [12, -18],
  [0, -16],
]);
/** A frost guard: a heavy wedge behind a crystal shield. */
export const frostGuard: CraftRig = {
  extent: 28,
  height: 30,
  silhouette: guardHull,
  body: (ctx, materials) => {
    solid(ctx, materials, guardHull, { color: '#6f8494', offset: 72 });
    stripe(ctx, guardHull, [0, -14], [0, 18], 2.4);
    crystal(ctx, -8, 14, 8, -0.3);
    crystal(ctx, 8, 14, 8, 0.3);
    crystal(ctx, 0, 18, 9, 0);
    canopy(ctx, 0, 0, 3, 4);
  },
  exhausts: [
    { x: -6, y: -16, length: -10, width: 3, flame: 'cold' },
    { x: 6, y: -16, length: -10, width: 3, flame: 'cold' },
  ],
  lights: [{ x: 0, y: -10, color: NAV_RED, phase: 0 }],
  rotors: [],
};

/** The Iceberg's heart: a dark core seen through cracked ice. */
export const icebergCore: CraftRig = {
  extent: 30,
  height: 56,
  silhouette: polygon(20, 7, 0),
  body: (ctx, materials) => {
    solid(ctx, materials, polygon(20, 7, 0), { color: '#5b7080', offset: 102 });
    for (let index = 0; index < 7; index++) {
      const angle = (index / 7) * Math.PI * 2;
      crystal(ctx, Math.cos(angle) * 12, Math.sin(angle) * 12, 7, angle + Math.PI / 2);
    }
    solid(ctx, materials, ellipse(0, 0, 7, 7), {
      material: 'tread',
      color: LIVERY.steel,
      tile: 12,
    });
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: FROST, phase: 0 }],
  rotors: [],
};

/** One slab of the Iceberg's shell. */
export const iceSlab: CraftRig = {
  extent: 16,
  height: 56,
  silhouette: polygon(12, 5, 0),
  body: ctx => {
    crystal(ctx, 0, 0, 14, 0);
    crystal(ctx, -5, 3, 8, -0.6);
    crystal(ctx, 5, 3, 8, 0.6);
  },
  exhausts: [],
  lights: [],
  rotors: [],
};

const breakerHull = mirrored([
  [0, 26],
  [14, 16],
  [22, -10],
  [16, -32],
  [0, -34],
]);
/** The Icebreaker's hull: a long armoured ship with a ram bow. */
export const icebreakerHull: CraftRig = {
  extent: 40,
  height: 60,
  silhouette: breakerHull,
  body: (ctx, materials) => {
    solid(ctx, materials, breakerHull, { color: '#6f8494', offset: 103 });
    for (const y of [-20, -6, 8]) {
      seam(ctx, [
        [-18, y],
        [18, y],
      ]);
    }
    stripe(ctx, breakerHull, [0, -30], [0, 22], 3);
    solid(ctx, materials, box(-6, -16, 12, 10, 2), { color: LIVERY.armour, offset: 104 });
  },
  exhausts: [
    { x: -9, y: -33, length: -16, width: 4, flame: 'cold' },
    { x: 9, y: -33, length: -16, width: 4, flame: 'cold' },
  ],
  lights: [{ x: 0, y: -11, color: FROST, phase: 0 }],
  rotors: [],
};

/** A shield generator: a coil that glows while it holds the shield up. */
export const generator: CraftRig = {
  extent: 14,
  height: 60,
  silhouette: ellipse(0, 0, 9, 9),
  body: (ctx, materials) => {
    solid(ctx, materials, ellipse(0, 0, 9, 9), { color: LIVERY.armour, offset: 105 });
    for (const radius of [4, 7]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      glowStroke(ctx, FROST, 1.2, 4);
    }
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: FROST, phase: 0 }],
  rotors: [],
};

/** A frost cannon on the Icebreaker's flank. */
export const frostCannon: CraftRig = {
  extent: 12,
  height: 60,
  silhouette: polygon(7, 6, 0),
  body: (ctx, materials) => {
    barrel(ctx, 0, 3, 3, 10);
    solid(ctx, materials, polygon(7, 6, 0), { color: '#8fa3b0', offset: 106 });
  },
  exhausts: [],
  lights: [],
  rotors: [],
};
