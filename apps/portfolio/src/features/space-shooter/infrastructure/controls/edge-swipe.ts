import type { QuickMenu } from '../../domain/ports/control-source';

/** How close to an edge a touch must start, in CSS pixels, to count as an edge swipe. */
const EDGE_ZONE = 28;
/** How far the finger must travel away from the edge before the menu opens. */
const TRAVEL = 36;

type Edge = 'left' | 'bottom';

interface Bounds {
  readonly left: number;
  readonly bottom: number;
}

/**
 * Tells a swipe in from the screen's edge — the left edge opens the specials, the bottom one the
 * weapons — from a touch that steers the ship. A swipe answers once, then goes quiet.
 */
export class EdgeSwipe {
  private edge: Edge | undefined;
  private originX = 0;
  private originY = 0;

  /** Answers whether the touch began at an edge; such a touch never steers. */
  start(x: number, y: number, bounds: Bounds): boolean {
    this.originX = x;
    this.originY = y;
    if (x - bounds.left < EDGE_ZONE) {
      this.edge = 'left';
    } else if (bounds.bottom - y < EDGE_ZONE) {
      this.edge = 'bottom';
    } else {
      this.edge = undefined;
    }
    return this.edge !== undefined;
  }

  move(x: number, y: number): QuickMenu | undefined {
    const dx = x - this.originX;
    const dy = this.originY - y;
    if (this.edge === 'left' && dx > TRAVEL && dx > Math.abs(dy)) {
      this.edge = undefined;
      return 'specials';
    }
    if (this.edge === 'bottom' && dy > TRAVEL && dy > Math.abs(dx)) {
      this.edge = undefined;
      return 'weapons';
    }
    return undefined;
  }
}
