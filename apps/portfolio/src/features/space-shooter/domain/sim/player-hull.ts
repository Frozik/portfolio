import type { ProjectileBody } from '../content/projectile-body';
import { type Capsule, capsuleTouchesPolygon, type Point } from '../geometry/capsule-polygon';

/** The right half of the ship's outline, nose up, centre at the origin; the drawing uses it too. */
export const PLAYER_HULL_HALF: readonly Point[] = [
  [0, -24],
  [4, -13],
  [5.6, -1.6],
  [15.2, 8],
  [16.8, 15.2],
  [6.4, 12],
  [4.8, 16.8],
  [0, 14.4],
];

const PLAYER_HULL: readonly Point[] = [
  ...PLAYER_HULL_HALF,
  ...PLAYER_HULL_HALF.toReversed().map(([x, y]): Point => [-x, y]),
];

const HULL_BOX = {
  left: Math.min(...PLAYER_HULL.map(([x]) => x)),
  right: Math.max(...PLAYER_HULL.map(([x]) => x)),
  top: Math.min(...PLAYER_HULL.map(([, y]) => y)),
  bottom: Math.max(...PLAYER_HULL.map(([, y]) => y)),
} as const;

/**
 * Whether a capsule, given relative to the ship's centre, overlaps the hull. Its bounding box is
 * tried first: almost every shot on screen is far away and is turned down by four comparisons, so
 * only the few around the ship pay for the exact test. One ship against all the shots needs no
 * spatial index: filling one every frame would cost more than this pass.
 */
export function touchesHull({ a, b, radius }: Capsule): boolean {
  const isApart =
    Math.min(a[0], b[0]) - radius > HULL_BOX.right ||
    Math.max(a[0], b[0]) + radius < HULL_BOX.left ||
    Math.min(a[1], b[1]) - radius > HULL_BOX.bottom ||
    Math.max(a[1], b[1]) + radius < HULL_BOX.top;
  return !isApart && capsuleTouchesPolygon({ a, b, radius }, PLAYER_HULL);
}

/**
 * Whether a shot's body overlaps the ship's hull. The shot sits at (dx, dy) from the ship's centre
 * and flies along (vx, vy); its body stretches ahead of and behind that point along the flight.
 */
export function shotHitsHull(
  dx: number,
  dy: number,
  vx: number,
  vy: number,
  body: ProjectileBody
): boolean {
  const reach = Math.max(body.front, body.back) + body.radius;
  if (
    dx - reach > HULL_BOX.right ||
    dx + reach < HULL_BOX.left ||
    dy - reach > HULL_BOX.bottom ||
    dy + reach < HULL_BOX.top
  ) {
    return false;
  }
  const speed = Math.hypot(vx, vy);
  const [dirX, dirY] = speed > 0 ? [vx / speed, vy / speed] : [0, 1];
  return touchesHull({
    a: [dx + dirX * body.front, dy + dirY * body.front],
    b: [dx - dirX * body.back, dy - dirY * body.back],
    radius: body.radius,
  });
}
