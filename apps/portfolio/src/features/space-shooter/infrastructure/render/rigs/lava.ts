import { barrel, ellipse, mirrored, polygon, seam, solid, stripe } from '../metal-art';
import { glowDot, glowStroke } from '../neon';
import { type CraftRig, ORANGE } from './rig';

const MAGMA = '#ff7a2a';
const BASALT = '#6a5a52';

/** Glowing cracks across a basalt surface. */
function cracks(
  ctx: CanvasRenderingContext2D,
  lines: readonly (readonly [number, number, number, number])[]
): void {
  for (const [x0, y0, x1, y1] of lines) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    glowStroke(ctx, MAGMA, 1.2, 4);
  }
}

const salamanderHull = mirrored([
  [0, 18],
  [6, 8],
  [14, 2],
  [8, -6],
  [4, -18],
  [0, -16],
]);
/** A salamander: a long, low craft of dark plates with a magma glow at its throat. */
export const salamander: CraftRig = {
  extent: 22,
  height: 18,
  silhouette: salamanderHull,
  body: (ctx, materials) => {
    solid(ctx, materials, salamanderHull, { color: BASALT, offset: 84 });
    cracks(ctx, [
      [0, -12, 0, 12],
      [-8, 0, 8, 0],
    ]);
    glowDot(ctx, 0, 14, 3, MAGMA);
  },
  exhausts: [{ x: 0, y: -16, length: -10, width: 2.8 }],
  lights: [],
  rotors: [],
};

/** A mote of an ash swarm: a cinder with an ember heart. */
export const ashMote: CraftRig = {
  extent: 10,
  height: 14,
  silhouette: polygon(6, 5, 0),
  body: (ctx, materials) => {
    solid(ctx, materials, polygon(6, 5, 0), { color: '#2a2422', offset: 85 });
    glowDot(ctx, 0, 0, 2.5, MAGMA);
  },
  exhausts: [],
  lights: [],
  rotors: [],
};

const crabShell = ellipse(0, 0, 22, 16);
/** A magma crab: a wide basalt shell with claws in front. */
export const magmaCrab: CraftRig = {
  extent: 30,
  height: 26,
  silhouette: crabShell,
  body: (ctx, materials) => {
    for (const side of [-1, 1]) {
      solid(ctx, materials, ellipse(side * 16, 16, 7, 5), { color: BASALT, offset: 86 + side });
    }
    for (let index = -2; index <= 2; index++) {
      barrel(ctx, index * 6, 10, 2.4, 6);
    }
    solid(ctx, materials, crabShell, { color: BASALT, offset: 88 });
    cracks(ctx, [
      [-14, -6, 0, 4],
      [0, 4, 14, -6],
      [0, 4, 0, 14],
    ]);
  },
  exhausts: [
    { x: -10, y: -15, length: -8, width: 3 },
    { x: 10, y: -15, length: -8, width: 3 },
  ],
  lights: [{ x: 0, y: 0, color: ORANGE, phase: 0 }],
  rotors: [],
};

const golemBody = polygon(20, 7, Math.PI / 2);
/** The Golem: a hulk of basalt with a furnace heart. */
export const golemCore: CraftRig = {
  extent: 28,
  height: 56,
  silhouette: golemBody,
  body: (ctx, materials) => {
    solid(ctx, materials, golemBody, { color: BASALT, offset: 113 });
    cracks(ctx, [
      [-12, -10, 0, 0],
      [12, -10, 0, 0],
      [0, 0, 0, 16],
      [-14, 6, 14, 6],
    ]);
    glowDot(ctx, 0, 0, 6, MAGMA);
  },
  exhausts: [],
  lights: [],
  rotors: [],
};

/** One of the Golem's fists, which break off and pound on their own. */
export const golemFist: CraftRig = {
  extent: 16,
  height: 56,
  silhouette: polygon(11, 6, 0),
  body: (ctx, materials) => {
    solid(ctx, materials, polygon(11, 6, 0), { color: BASALT, offset: 114 });
    cracks(ctx, [
      [-6, -4, 6, 4],
      [-6, 4, 6, -4],
    ]);
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: MAGMA, phase: 0 }],
  rotors: [],
};

const volcanoCone = polygon(30, 9, 0);
/** The Volcano: a cone of rock with a glowing crater, rising out of the lava. */
export const volcanoCore: CraftRig = {
  extent: 40,
  height: 40,
  silhouette: volcanoCone,
  body: (ctx, materials) => {
    solid(ctx, materials, volcanoCone, { color: BASALT, offset: 115 });
    for (let index = 0; index < 9; index++) {
      const angle = (index / 9) * Math.PI * 2;
      seam(ctx, [
        [Math.cos(angle) * 12, Math.sin(angle) * 12],
        [Math.cos(angle) * 28, Math.sin(angle) * 28],
      ]);
    }
    solid(ctx, materials, ellipse(0, 0, 11, 11), { color: '#1a1412', offset: 116 });
    stripe(ctx, volcanoCone, [-24, 10], [24, 10], 2);
    glowDot(ctx, 0, 0, 9, MAGMA);
  },
  exhausts: [],
  lights: [{ x: 0, y: 0, color: MAGMA, phase: 0 }],
  rotors: [],
};
