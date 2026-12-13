import { ellipse, mirrored, polygon, seam, solid } from '../metal-art';
import { glowDot, glowStroke, PALETTE, TAU } from '../neon';
import { type CraftRig, ION } from './rig';

const VOID_HULL = '#2a2440';

const phantomHull = mirrored([
  [0, 14],
  [8, 4],
  [12, -8],
  [4, -6],
  [0, -12],
]);
/** A phantom: a ghostly dart that barely holds its shape. */
export const phantom: CraftRig = {
  extent: 18,
  height: 26,
  silhouette: phantomHull,
  body: (ctx, materials) => {
    solid(ctx, materials, phantomHull, { color: VOID_HULL, offset: 97, light: 0.8 });
    glowDot(ctx, 0, 4, 2.6, ION);
  },
  exhausts: [{ x: 0, y: -11, length: -8, width: 2, flame: 'ion' }],
  lights: [],
  rotors: [],
};

/** A singularity layer: a sphere girdled by a ring that holds its well in check. */
export const singularity: CraftRig = {
  extent: 22,
  height: 26,
  silhouette: ellipse(0, 0, 14, 14),
  body: (ctx, materials) => {
    solid(ctx, materials, ellipse(0, 0, 10, 10), { color: '#141020', offset: 98 });
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 5, 0, 0, TAU);
    glowStroke(ctx, PALETTE.ion, 1.6, 5);
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: ION, phase: 0 }],
  rotors: [],
};

const echoHull = mirrored([
  [0, -14],
  [4, -6],
  [12, 4],
  [10, 10],
  [3, 8],
  [0, 12],
]);
/** An echo: the player's ship drawn backwards in violet, mirroring every move. */
export const echo: CraftRig = {
  extent: 16,
  height: 26,
  silhouette: echoHull,
  body: (ctx, materials) => {
    solid(ctx, materials, echoHull, { color: '#5a4a8a', offset: 99 });
    seam(ctx, [
      [-4, 0],
      [4, 0],
    ]);
  },
  exhausts: [{ x: 0, y: -12, length: -8, width: 2, flame: 'ion' }],
  lights: [{ x: 0, y: 6, color: ION, phase: 0 }],
  rotors: [],
};

/** The Warden: a crystal lens held in a dark frame. */
export const wardenCore: CraftRig = {
  extent: 30,
  height: 56,
  silhouette: polygon(20, 3, Math.PI / 2),
  body: (ctx, materials) => {
    solid(ctx, materials, polygon(22, 6, 0), { color: VOID_HULL, offset: 131 });
    solid(ctx, materials, polygon(12, 3, Math.PI / 2), {
      color: '#d6ecff',
      offset: 132,
      light: 1.4,
    });
    glowDot(ctx, 0, 0, 6, ION);
  },
  exhausts: [],
  lights: [],
  rotors: [],
};

/** A prism the Warden aims its beams through. */
export const prismPart: CraftRig = {
  extent: 12,
  height: 56,
  silhouette: polygon(8, 3, Math.PI / 2),
  body: (ctx, materials) => {
    solid(ctx, materials, polygon(8, 3, Math.PI / 2), {
      color: '#d6ecff',
      offset: 133,
      light: 1.4,
    });
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: ION, phase: 0 }],
  rotors: [],
};

/** The Devourer: a dark mass with a ring of claws round its mouth. */
export const devourerCore: CraftRig = {
  extent: 40,
  height: 60,
  silhouette: ellipse(0, 0, 30, 30),
  body: (ctx, materials) => {
    solid(ctx, materials, ellipse(0, 0, 30, 30), { color: '#1b1830', offset: 134 });
    for (let index = 0; index < 12; index++) {
      const angle = (index / 12) * TAU;
      seam(ctx, [
        [Math.cos(angle) * 14, Math.sin(angle) * 14],
        [Math.cos(angle) * 28, Math.sin(angle) * 28],
      ]);
    }
    solid(ctx, materials, ellipse(0, 0, 12, 12), { color: '#050308', offset: 135 });
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, TAU);
    glowStroke(ctx, PALETTE.ion, 2, 8);
  },
  exhausts: [],
  lights: [],
  rotors: [],
};

/** The Devourer's open maw: the mass torn wide round a burning heart. */
export const devourerMaw: CraftRig = {
  extent: 44,
  height: 60,
  silhouette: polygon(32, 10, 0),
  body: (ctx, materials) => {
    solid(ctx, materials, polygon(32, 10, 0), { color: '#1b1830', offset: 136 });
    for (let index = 0; index < 10; index++) {
      const angle = (index / 10) * TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 30, Math.sin(angle) * 30);
      ctx.lineTo(Math.cos(angle + 0.15) * 16, Math.sin(angle + 0.15) * 16);
      glowStroke(ctx, '#ff7a2a', 1.6, 6);
    }
    solid(ctx, materials, ellipse(0, 0, 15, 15), { color: '#050308', offset: 137 });
    glowDot(ctx, 0, 0, 7, '#ff7a2a');
  },
  exhausts: [],
  lights: [],
  rotors: [],
};

/** One of the Devourer's claws. */
export const claw: CraftRig = {
  extent: 14,
  height: 60,
  silhouette: mirrored([
    [0, 12],
    [6, 0],
    [4, -10],
    [0, -8],
  ]),
  body: (ctx, materials) => {
    solid(
      ctx,
      materials,
      mirrored([
        [0, 12],
        [6, 0],
        [4, -10],
        [0, -8],
      ]),
      { color: '#3a2f5a', offset: 138 }
    );
  },
  exhausts: [],
  lights: [{ x: 0, y: 2, color: ION, phase: 0 }],
  rotors: [],
};
