export const SANDWORM = {
  /** Field units a second it crawls under the sand. */
  speed: 38,
  /** It sways across its way, one full swing every `wavelength` units of its path. */
  sway: { amplitude: 12, wavelength: 90 },
  lifeSeconds: [5, 8],
  /** The ridge over it rises this long after it shows and settles this long before it goes. */
  fadeSeconds: 0.8,
  bodyLength: 110,
} as const;

/** A worm under the sand: it crawls on from where it showed until it sinks too deep to see. */
export interface Sandworm {
  readonly x: number;
  /** Where on the track it showed, so it rides down with the ground. */
  readonly at: number;
  readonly heading: number;
  readonly lifeSeconds: number;
  age: number;
}

interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

/** The rise in the dunes over the buried body: a ridge from its tail through its middle to its head. */
export interface SandwormMound {
  readonly head: ScreenPoint;
  readonly middle: ScreenPoint;
  readonly tail: ScreenPoint;
  /** How high the sand stands at the peak of the ridge. */
  readonly height: number;
  readonly radius: number;
}

const MOUND_RADIUS = 13;

/** How plain it is to see: it comes up at the start and sinks away at the end of its life. */
export function sandwormPresence(worm: Sandworm): number {
  const rising = worm.age / SANDWORM.fadeSeconds;
  const sinking = (worm.lifeSeconds - worm.age) / SANDWORM.fadeSeconds;
  return Math.max(0, Math.min(1, rising, sinking));
}

/** A point of its path on the ground, `distance` along it from where it showed. */
function groundPoint(
  worm: Sandworm,
  distance: number
): { readonly x: number; readonly at: number } {
  const along = Math.max(distance, 0);
  const sway = SANDWORM.sway.amplitude * Math.sin((along / SANDWORM.sway.wavelength) * Math.PI * 2);
  const dirX = Math.sin(worm.heading);
  const dirY = Math.cos(worm.heading);
  return { x: worm.x + dirX * along + dirY * sway, at: worm.at - dirY * along + dirX * sway };
}

function pathPoint(worm: Sandworm, scroll: number, distance: number): ScreenPoint {
  const point = groundPoint(worm, distance);
  return { x: point.x, y: scroll - point.at };
}

/** Something standing on the ground: where it is on the track and how far it reaches. */
export interface GroundObstacle {
  readonly x: number;
  readonly at: number;
  readonly radius: number;
}

/** The ridge over a worm must keep this far off anything standing on the ground. */
const CLEARANCE = MOUND_RADIUS * 2;
const PATH_STEP = 6;

/** Whether its whole way, from where it shows to where it sinks, keeps clear of everything on the ground. */
export function sandwormKeepsClear(worm: Sandworm, obstacles: readonly GroundObstacle[]): boolean {
  const reach = SANDWORM.speed * worm.lifeSeconds;
  for (let distance = 0; distance <= reach; distance += PATH_STEP) {
    const point = groundPoint(worm, distance);
    const blocked = obstacles.some(
      obstacle =>
        Math.hypot(point.x - obstacle.x, point.at - obstacle.at) < obstacle.radius + CLEARANCE
    );
    if (blocked) {
      return false;
    }
  }
  return true;
}

/** Where its head was at an age. */
export function sandwormHead(worm: Sandworm, scroll: number, age = worm.age): ScreenPoint {
  return pathPoint(worm, scroll, SANDWORM.speed * Math.max(age, 0));
}

/** The dunes over its buried body, from its head back along the way it came. */
export function sandwormMound(worm: Sandworm, scroll: number): SandwormMound {
  const head = SANDWORM.speed * worm.age;
  const tail = Math.max(0, head - SANDWORM.bodyLength);
  return {
    head: pathPoint(worm, scroll, head),
    middle: pathPoint(worm, scroll, (head + tail) / 2),
    tail: pathPoint(worm, scroll, tail),
    height: sandwormPresence(worm),
    radius: MOUND_RADIUS,
  };
}
