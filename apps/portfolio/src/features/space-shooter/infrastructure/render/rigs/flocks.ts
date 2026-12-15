import { ellipse, LIVERY, mirrored, polygon, solid, stripe } from '../metal-art';
import { glowDot, glowStroke } from '../neon';
import { type CraftRig, ION, NAV_RED, ORANGE } from './rig';

const swiftHull = mirrored([
  [0, 11],
  [3, 3],
  [10, -5],
  [9, -8],
  [2, -5],
  [0, -9],
]);
/** A swift: a light swept-wing jet. */
export const swift: CraftRig = {
  extent: 13,
  height: 22,
  silhouette: swiftHull,
  body: (ctx, materials) => {
    solid(ctx, materials, swiftHull, { color: '#b9c3cc', offset: 140 });
    stripe(ctx, swiftHull, [0, -7], [0, 9], 1.4);
  },
  exhausts: [{ x: 0, y: -9, length: -6, width: 2 }],
  lights: [{ x: 0, y: 4, color: NAV_RED, phase: 0 }],
  rotors: [],
};

/** A dust moth: two broad rust-coloured wings round a thin body. */
export const dustMoth: CraftRig = {
  extent: 13,
  height: 16,
  silhouette: ellipse(0, 0, 11, 7),
  body: (ctx, materials) => {
    solid(ctx, materials, ellipse(-6, 0, 6, 7), { color: '#c0703f', offset: 141 });
    solid(ctx, materials, ellipse(6, 0, 6, 7), { color: '#c0703f', offset: 142 });
    solid(ctx, materials, ellipse(0, 0, 2, 7), { color: LIVERY.steel, offset: 143 });
  },
  exhausts: [],
  lights: [{ x: 0, y: 5, color: ORANGE, phase: 0 }],
  rotors: [],
};

const WISP = { pale: '#efe4ff', core: '#5ff0e0', veil: 'rgba(126,84,230,0.38)' } as const;

/** The wisp's wings: a crescent bowed forward, its horns swept back. */
function wispWings(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(-11, -6);
  ctx.quadraticCurveTo(-9, 8, 0, 10);
  ctx.quadraticCurveTo(9, 8, 11, -6);
  ctx.quadraticCurveTo(5, 1, 0, 2);
  ctx.quadraticCurveTo(-5, 1, -11, -6);
  ctx.closePath();
}

/** The wisp: a small alien glider of the nebula — a neon crescent, a seeing core, two trailing threads. */
export const wisp: CraftRig = {
  extent: 14,
  height: 20,
  silhouette: wispWings,
  body: ctx => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, -6);
    ctx.quadraticCurveTo(-12, -10, -8, -13);
    ctx.moveTo(11, -6);
    ctx.quadraticCurveTo(12, -10, 8, -13);
    glowStroke(ctx, ION, 0.9, 3);
    wispWings(ctx);
    ctx.fillStyle = WISP.veil;
    ctx.fill();
    glowStroke(ctx, ION, 1.4, 5);
    ctx.beginPath();
    ctx.moveTo(-7, -1);
    ctx.quadraticCurveTo(0, 6, 7, -1);
    glowStroke(ctx, WISP.pale, 0.7, 2);
    ctx.restore();
    glowDot(ctx, 0, 4, 4, WISP.core);
  },
  exhausts: [],
  lights: [{ x: 0, y: 4, color: WISP.core, phase: 0 }],
  rotors: [],
};

/** A survey probe: a ball between two solar panels. */
export const probe: CraftRig = {
  extent: 14,
  height: 24,
  silhouette: ellipse(0, 0, 12, 5),
  body: (ctx, materials) => {
    solid(ctx, materials, ellipse(-8, 0, 4, 3), { color: '#3c5a8a', offset: 144 });
    solid(ctx, materials, ellipse(8, 0, 4, 3), { color: '#3c5a8a', offset: 145 });
    solid(ctx, materials, ellipse(0, 0, 4, 4), { color: '#9aa0a6', offset: 146 });
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: NAV_RED, phase: 0.3 }],
  rotors: [],
};

/** A snowflake: six frosted spokes. */
export const snowflake: CraftRig = {
  extent: 12,
  height: 18,
  silhouette: polygon(8, 6, 0),
  body: ctx => {
    for (let spoke = 0; spoke < 6; spoke++) {
      const angle = (spoke / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle) * 9, Math.sin(angle) * 9);
      glowStroke(ctx, '#d8f8ff', 1.6, 4);
    }
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: '#bff4ff', phase: 0 }],
  rotors: [],
};

/** A rivet bot: a hazard-striped puck with a grabber. */
export const rivet: CraftRig = {
  extent: 12,
  height: 20,
  silhouette: polygon(8, 8, Math.PI / 8),
  body: (ctx, materials) => {
    solid(ctx, materials, polygon(8, 8, Math.PI / 8), { color: '#d9b84a', offset: 147 });
    solid(ctx, materials, ellipse(0, 0, 3.5, 3.5), { color: LIVERY.steel, offset: 148 });
  },
  exhausts: [{ x: 0, y: -8, length: -5, width: 2 }],
  lights: [{ x: 0, y: 0, color: ORANGE, phase: 0.5 }],
  rotors: [],
};

/** A cinder: a glowing ember with a dark crust. */
export const cinder: CraftRig = {
  extent: 12,
  height: 18,
  silhouette: polygon(7, 5, 0.4),
  body: (ctx, materials) => {
    solid(ctx, materials, polygon(7, 5, 0.4), { color: '#4a3a34', offset: 149 });
    glowDot(ctx, 0, 0, 4, '#ff7a2a');
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: '#ff7a2a', phase: 0 }],
  rotors: [],
};

/** A gnat: a green insect with two blurred wing pairs. */
export const gnat: CraftRig = {
  extent: 11,
  height: 14,
  silhouette: ellipse(0, 0, 8, 6),
  body: (ctx, materials) => {
    for (const x of [-5, 5]) {
      ctx.fillStyle = 'rgba(200,255,200,0.35)';
      ctx.beginPath();
      ctx.ellipse(x, -1, 4, 2.6, x < 0 ? -0.4 : 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    solid(ctx, materials, ellipse(0, 0, 2.6, 5), { color: '#5f8f3a', offset: 150 });
  },
  exhausts: [],
  lights: [{ x: 0, y: 3, color: '#8dff6a', phase: 0 }],
  rotors: [],
};

const fighterHull = mirrored([
  [0, 13],
  [3, 5],
  [11, -2],
  [11, -7],
  [3, -6],
  [2, -11],
  [0, -11],
]);
/** A fighter: the fleet's small grey interceptor. */
export const fighter: CraftRig = {
  extent: 14,
  height: 24,
  silhouette: fighterHull,
  body: (ctx, materials) => {
    solid(ctx, materials, fighterHull, { color: '#7d8590', offset: 151 });
    stripe(ctx, fighterHull, [0, -9], [0, 11], 1.4);
  },
  exhausts: [{ x: 0, y: -11, length: -7, width: 2.4 }],
  lights: [{ x: 0, y: 5, color: NAV_RED, phase: 0.2 }],
  rotors: [],
};

/** A void mote: a dark bead in a violet halo. */
export const mote: CraftRig = {
  extent: 12,
  height: 20,
  silhouette: ellipse(0, 0, 6, 6),
  body: ctx => {
    glowDot(ctx, 0, 0, 7, '#7b4bff');
    ctx.fillStyle = '#0b0614';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
  },
  exhausts: [],
  lights: [],
  rotors: [],
};
