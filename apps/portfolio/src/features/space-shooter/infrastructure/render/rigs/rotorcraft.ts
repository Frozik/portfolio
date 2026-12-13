import {
  box,
  canopy,
  LIVERY,
  type Materials,
  mirrored,
  missile,
  rivets,
  seam,
  solid,
  stripe,
} from '../metal-art';
import { type CraftRig, NAV_GREEN, NAV_RED, ORANGE } from './rig';

function tailBoom(ctx: CanvasRenderingContext2D, materials: Materials, length: number): void {
  solid(ctx, materials, box(-1.8, -length, 3.6, length - 6, 1.5), { offset: 11 });
  solid(ctx, materials, box(-7, -length + 1, 14, 3, 1), { color: LIVERY.armour, offset: 12 });
}

function skids(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.strokeStyle = '#1d2024';
  ctx.lineWidth = 1.4;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 8, -8);
    ctx.lineTo(side * 8, 14);
    ctx.stroke();
  }
  ctx.restore();
}

const chopperBody = mirrored([
  [0, 16],
  [5, 13],
  [7, 4],
  [6, -6],
  [3, -10],
  [0, -11],
]);
export const chopper: CraftRig = {
  extent: 30,
  height: 22,
  silhouette: ctx => {
    chopperBody(ctx);
    ctx.rect(-2, -28, 4, 20);
  },
  body: (ctx, materials) => {
    skids(ctx);
    tailBoom(ctx, materials, 28);
    solid(ctx, materials, chopperBody, { offset: 13 });
    stripe(ctx, chopperBody, [6, -2], [6, -6], 2);
    canopy(ctx, 0, 9, 4.4, 5.5);
  },
  exhausts: [],
  lights: [
    { x: -6, y: 0, color: NAV_RED, phase: 0 },
    { x: 6, y: 0, color: NAV_GREEN, phase: 1 },
  ],
  rotors: [
    { x: 0, y: -1, radius: 20, blades: 4, speed: 24 },
    { x: 3.5, y: -25, radius: 5, blades: 2, speed: 60 },
  ],
};

const gunshipBody = mirrored([
  [0, 31],
  [7, 28],
  [9, 18],
  [9, -22],
  [7, -30],
  [0, -32],
]);
export const gunship: CraftRig = {
  extent: 42,
  height: 26,
  silhouette: gunshipBody,
  body: (ctx, materials) => {
    for (const side of [-1, 1]) {
      solid(ctx, materials, box(side > 0 ? 9 : -21, -2, 12, 4, 1), { color: LIVERY.armour });
      solid(ctx, materials, box(side * 18 - 3.5, -4, 7, 14, 3), {
        material: 'tread',
        color: '#7d8389',
        tile: 18,
      });
      missile(ctx, side * 18, 2, 0.9);
    }
    solid(ctx, materials, gunshipBody, { offset: 14 });
    for (const y of [-14, -4, 6]) {
      seam(ctx, [
        [-9, y],
        [9, y],
      ]);
    }
    rivets(ctx, [
      [-6, -18],
      [6, -18],
      [-6, 10],
      [6, 10],
    ]);
    stripe(ctx, gunshipBody, [9, 0], [9, -10], 3);
    canopy(ctx, 0, 25, 5.5, 3.5);
  },
  exhausts: [],
  lights: [
    { x: 0, y: -30, color: NAV_RED, phase: 0 },
    { x: -18, y: 12, color: ORANGE, phase: 1 },
    { x: 18, y: 12, color: ORANGE, phase: 2 },
  ],
  rotors: [
    { x: 0, y: 17, radius: 21, blades: 3, speed: 22 },
    { x: 0, y: -18, radius: 21, blades: 3, speed: -22 },
  ],
};
