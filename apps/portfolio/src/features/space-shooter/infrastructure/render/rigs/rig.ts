import type { Materials, Path } from '../metal-art';

export type Flame = 'hot' | 'ion' | 'cold';

/** An engine nozzle: the plume points down the screen for a positive `length`, up for a negative. */
interface Exhaust {
  readonly x: number;
  readonly y: number;
  readonly length: number;
  readonly width: number;
  /** The colour of the burn; hot orange unless said otherwise. */
  readonly flame?: Flame;
}

interface NavLight {
  readonly x: number;
  readonly y: number;
  readonly color: string;
  /** Lights blink out of step with each other. */
  readonly phase: number;
}

interface Rotor {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly blades: 2 | 3 | 4;
  /** Radians per second; the sign is the turning direction. */
  readonly speed: number;
}

/**
 * How an enemy is put on screen: a still body baked once, the outline its shadow takes, how high
 * it flies, and the parts that move — plumes, blinking lights, rotors — drawn over it each frame.
 */
export interface CraftRig {
  readonly extent: number;
  readonly height: number;
  readonly silhouette: Path;
  readonly body: (ctx: CanvasRenderingContext2D, materials: Materials) => void;
  readonly exhausts: readonly Exhaust[];
  readonly lights: readonly NavLight[];
  readonly rotors: readonly Rotor[];
  /** A soft glow around the craft, e.g. the gold of a weapon carrier. */
  readonly aura?: string;
}

export const NAV_RED = '#ff3b4b';
export const NAV_GREEN = '#7dff9a';
export const ION = '#b48cff';
export const ORANGE = '#ff9a3c';
