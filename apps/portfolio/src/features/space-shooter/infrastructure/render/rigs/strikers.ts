import {
  barrel,
  canopy,
  ellipse,
  LIVERY,
  mirrored,
  polygon,
  seam,
  solid,
  stripe,
} from '../metal-art';
import { glowDot, glowStroke } from '../neon';
import { type CraftRig, ION, NAV_GREEN, NAV_RED, ORANGE } from './rig';

const raiderHull = mirrored([
  [0, 16],
  [4, 6],
  [14, -2],
  [14, -10],
  [6, -8],
  [4, -15],
  [0, -14],
]);
/** A raider: a twin-gun jet with swept wings. */
export const raider: CraftRig = {
  extent: 18,
  height: 26,
  silhouette: raiderHull,
  body: (ctx, materials) => {
    barrel(ctx, -5, 10, 1.6, 8);
    barrel(ctx, 5, 10, 1.6, 8);
    solid(ctx, materials, raiderHull, { color: '#8e9aa6', offset: 152 });
    stripe(ctx, raiderHull, [0, -12], [0, 14], 2);
    canopy(ctx, 0, 4, 2.4, 4);
  },
  exhausts: [
    { x: -3, y: -14, length: -8, width: 2.4 },
    { x: 3, y: -14, length: -8, width: 2.4 },
  ],
  lights: [
    { x: -13, y: -6, color: NAV_RED, phase: 0 },
    { x: 13, y: -6, color: NAV_GREEN, phase: 0.5 },
  ],
  rotors: [],
};

const skiffHull = mirrored([
  [0, 15],
  [10, 8],
  [12, -8],
  [6, -14],
  [0, -12],
]);
/** A dune skiff: a flat rust hull on two skids. */
export const duneSkiff: CraftRig = {
  extent: 18,
  height: 22,
  silhouette: skiffHull,
  body: (ctx, materials) => {
    solid(ctx, materials, skiffHull, { color: '#b5683a', offset: 153 });
    for (const x of [-9, 9]) {
      solid(ctx, materials, ellipse(x, 0, 2.4, 12), { color: LIVERY.steel, offset: 154 });
    }
    barrel(ctx, 0, 10, 2.2, 8);
    canopy(ctx, 0, -2, 3, 4);
  },
  exhausts: [{ x: 0, y: -13, length: -9, width: 3 }],
  lights: [{ x: 0, y: 8, color: ORANGE, phase: 0 }],
  rotors: [],
};

/** A manta: broad violet wings that ripple with light. */
export const manta: CraftRig = {
  extent: 24,
  height: 28,
  silhouette: ellipse(0, 0, 22, 12),
  body: (ctx, materials) => {
    const wings = mirrored([
      [0, 12],
      [12, 6],
      [22, -4],
      [10, -8],
      [0, -12],
    ]);
    solid(ctx, materials, wings, { color: '#5a4a8a', offset: 155 });
    for (const x of [-12, 12]) {
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(x, -2);
      glowStroke(ctx, ION, 1, 4);
    }
    glowDot(ctx, 0, 2, 4, ION);
  },
  exhausts: [{ x: 0, y: -12, length: -8, width: 3, flame: 'ion' }],
  lights: [{ x: 0, y: 2, color: ION, phase: 0 }],
  rotors: [],
};

const lancerHull = mirrored([
  [0, 20],
  [3, 8],
  [9, -6],
  [8, -14],
  [0, -12],
]);
/** A lancer: a long needle hull with a laser in its nose. */
export const lancer: CraftRig = {
  extent: 16,
  height: 26,
  silhouette: lancerHull,
  body: (ctx, materials) => {
    solid(ctx, materials, lancerHull, { color: '#a4a9ae', offset: 156 });
    seam(ctx, [
      [-6, -4],
      [6, -4],
    ]);
    glowDot(ctx, 0, 16, 3, '#ff4646');
  },
  exhausts: [{ x: 0, y: -12, length: -9, width: 3 }],
  lights: [{ x: 0, y: 2, color: NAV_RED, phase: 0 }],
  rotors: [],
};

/** A frost lancer: a lancer cased in ice, its nose a frost lens. */
export const frostLancer: CraftRig = {
  ...lancer,
  body: (ctx, materials) => {
    solid(ctx, materials, lancerHull, { color: '#9fc4d4', offset: 157 });
    stripe(ctx, lancerHull, [0, -10], [0, 18], 1.6);
    glowDot(ctx, 0, 16, 3.4, '#9fefff');
  },
  exhausts: [{ x: 0, y: -12, length: -9, width: 3, flame: 'cold' }],
  lights: [{ x: 0, y: 2, color: '#bff4ff', phase: 0 }],
};

/** A crane: a gantry with a hook arm and an arc coil. */
export const crane: CraftRig = {
  extent: 22,
  height: 30,
  silhouette: polygon(17, 4, Math.PI / 4),
  body: (ctx, materials) => {
    solid(ctx, materials, polygon(17, 4, Math.PI / 4), { color: '#d0a43a', offset: 158 });
    solid(ctx, materials, ellipse(0, 0, 7, 7), { color: LIVERY.steel, offset: 159 });
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    glowStroke(ctx, '#a0d8ff', 1.2, 5);
    barrel(ctx, 0, 14, 2, 6);
  },
  exhausts: [
    { x: -9, y: -9, length: -7, width: 2.4 },
    { x: 9, y: -9, length: -7, width: 2.4 },
  ],
  lights: [{ x: 0, y: 0, color: '#a0d8ff', phase: 0 }],
  rotors: [],
};

const scorcherHull = mirrored([
  [0, 18],
  [10, 10],
  [15, -4],
  [8, -15],
  [0, -13],
]);
/** A scorcher: a basalt brute with a flame nozzle under its chin. */
export const scorcher: CraftRig = {
  extent: 20,
  height: 28,
  silhouette: scorcherHull,
  body: (ctx, materials) => {
    barrel(ctx, 0, 14, 3.4, 8);
    solid(ctx, materials, scorcherHull, { color: '#6a5a52', offset: 160 });
    for (const [x0, y0, x1, y1] of [
      [-8, -6, -2, 6],
      [8, -6, 2, 6],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      glowStroke(ctx, '#ff7a2a', 1.2, 4);
    }
  },
  exhausts: [{ x: 0, y: -13, length: -10, width: 4 }],
  lights: [{ x: 0, y: 12, color: '#ff7a2a', phase: 0 }],
  rotors: [],
};

/** A mantis: a narrow green body with two raised blade arms. */
export const mantis: CraftRig = {
  extent: 18,
  height: 24,
  silhouette: ellipse(0, 0, 14, 14),
  body: (ctx, materials) => {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.strokeStyle = '#7fbf3a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(side * 3, 4);
      ctx.lineTo(side * 12, 10);
      ctx.lineTo(side * 8, 16);
      ctx.stroke();
      ctx.restore();
    }
    solid(ctx, materials, ellipse(0, 0, 4, 12), { color: '#4f7f2a', offset: 161 });
    glowDot(ctx, 0, 8, 2.6, '#8dff6a');
  },
  exhausts: [],
  lights: [{ x: 0, y: 8, color: '#8dff6a', phase: 0 }],
  rotors: [],
};

const corvetteHull = mirrored([
  [0, 24],
  [8, 16],
  [16, 0],
  [16, -18],
  [8, -24],
  [0, -22],
]);
/** A corvette: a gun-grey hull with rocket pods on its flanks. */
export const corvette: CraftRig = {
  extent: 24,
  height: 32,
  silhouette: corvetteHull,
  body: (ctx, materials) => {
    solid(ctx, materials, corvetteHull, { color: '#6f7780', offset: 162 });
    for (const y of [-12, 0, 12]) {
      seam(ctx, [
        [-12, y],
        [12, y],
      ]);
    }
    for (const x of [-14, 14]) {
      solid(ctx, materials, ellipse(x, 4, 3, 8), { color: LIVERY.armour, offset: 163 });
    }
    barrel(ctx, 0, 20, 2.4, 8);
    canopy(ctx, 0, 8, 3, 5);
  },
  exhausts: [
    { x: -6, y: -23, length: -12, width: 3.4 },
    { x: 6, y: -23, length: -12, width: 3.4 },
  ],
  lights: [
    { x: -16, y: -10, color: NAV_RED, phase: 0 },
    { x: 16, y: -10, color: NAV_GREEN, phase: 0.5 },
  ],
  rotors: [],
};

/** A wraith: a torn black cloak round a violet eye. */
export const wraith: CraftRig = {
  extent: 20,
  height: 30,
  silhouette: polygon(15, 3, Math.PI),
  body: (ctx, materials) => {
    solid(ctx, materials, polygon(15, 3, Math.PI), { color: '#1e1430', offset: 164 });
    ctx.beginPath();
    ctx.moveTo(-12, -7);
    ctx.lineTo(0, 12);
    ctx.lineTo(12, -7);
    glowStroke(ctx, '#7b4bff', 1, 5);
    glowDot(ctx, 0, 2, 4, '#7b4bff');
  },
  exhausts: [],
  lights: [{ x: 0, y: 2, color: '#7b4bff', phase: 0 }],
  rotors: [],
};
