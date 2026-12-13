import { ellipse, LIVERY, mirrored, polygon, seam, solid, stripe } from '../metal-art';
import { type CraftRig, ION } from './rig';

const SPARK_BLUE = '#5ab8ff';

/** Draws trailing tendrils under a bell, as soft violet strokes. */
function tendrils(
  ctx: CanvasRenderingContext2D,
  count: number,
  spread: number,
  length: number
): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(180,140,255,0.55)';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  for (let index = 0; index < count; index++) {
    const x = (index / (count - 1) - 0.5) * spread;
    ctx.beginPath();
    ctx.moveTo(x, 2);
    ctx.quadraticCurveTo(x + (index % 2 === 0 ? 4 : -4), length * 0.5, x, length);
    ctx.stroke();
  }
  ctx.restore();
}

const jellyBell = ellipse(0, -4, 14, 10);
/** A drifting ion jelly: a ribbed bell over trailing tendrils. */
export const jelly: CraftRig = {
  extent: 22,
  height: 20,
  silhouette: jellyBell,
  body: (ctx, materials) => {
    tendrils(ctx, 5, 18, 18);
    solid(ctx, materials, jellyBell, { color: LIVERY.stealth, offset: 50, light: 0.9 });
    for (const x of [-7, 0, 7]) {
      seam(ctx, [
        [x * 0.6, -12],
        [x, 4],
      ]);
    }
  },
  exhausts: [],
  lights: [{ x: 0, y: -4, color: ION, phase: 0 }],
  rotors: [],
};

const sparkHull = mirrored([
  [0, 10],
  [8, 0],
  [0, -10],
]);
/** A spark: a small, fast diamond crackling blue. */
export const spark: CraftRig = {
  extent: 14,
  height: 22,
  silhouette: sparkHull,
  body: (ctx, materials) => {
    solid(ctx, materials, sparkHull, { color: LIVERY.armour, offset: 51 });
    stripe(ctx, sparkHull, [0, -8], [0, 8], 1.6);
  },
  exhausts: [{ x: 0, y: -9, length: -8, width: 2, flame: 'ion' }],
  lights: [{ x: 0, y: 0, color: SPARK_BLUE, phase: 0 }],
  rotors: [],
};

const sowerDisc = polygon(14, 8, Math.PI / 8);
/** A sower: a flat disc with seed bays round its rim. */
export const sower: CraftRig = {
  extent: 20,
  height: 24,
  silhouette: sowerDisc,
  body: (ctx, materials) => {
    solid(ctx, materials, sowerDisc, { color: LIVERY.stealth, offset: 52 });
    for (let index = 0; index < 4; index++) {
      const angle = (index / 4) * Math.PI * 2 + Math.PI / 4;
      solid(ctx, materials, ellipse(Math.cos(angle) * 9, Math.sin(angle) * 9, 3, 3), {
        material: 'tread',
        color: LIVERY.steel,
        tile: 8,
      });
    }
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: ION, phase: 0 }],
  rotors: [],
};

const motherBell = ellipse(0, -6, 30, 22);
/** The Mother Jelly's bell: a great ribbed dome, its heart glowing through. */
export const motherJelly: CraftRig = {
  extent: 40,
  height: 60,
  silhouette: motherBell,
  body: (ctx, materials) => {
    tendrils(ctx, 9, 44, 34);
    solid(ctx, materials, motherBell, { color: LIVERY.stealth, offset: 95, light: 0.85 });
    for (let index = -3; index <= 3; index++) {
      seam(ctx, [
        [index * 3, -26],
        [index * 8, 12],
      ]);
    }
    solid(ctx, materials, ellipse(0, -6, 10, 8), { material: 'tread', color: '#6b5a9a', tile: 14 });
  },
  exhausts: [],
  lights: [
    { x: 0, y: -6, color: ION, phase: 0 },
    { x: -18, y: -2, color: ION, phase: 1 },
    { x: 18, y: -2, color: ION, phase: 2 },
  ],
  rotors: [],
};

const tentacleBulb = ellipse(0, 0, 7, 9);
/** One of the Mother Jelly's tentacles: a bulb that sheds and hunts on its own. */
export const tentacle: CraftRig = {
  extent: 14,
  height: 50,
  silhouette: tentacleBulb,
  body: (ctx, materials) => {
    tendrils(ctx, 3, 8, 12);
    solid(ctx, materials, tentacleBulb, { color: '#4a3e6a', offset: 96 });
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: SPARK_BLUE, phase: 0 }],
  rotors: [],
};
