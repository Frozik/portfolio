import { describe, expect, it } from 'vitest';

import { createMotion, entryPoint, type MotionEnv } from './motion';

const ENV: MotionEnv = {
  playerX: 270,
  playerY: 520,
  fieldLeft: 0,
  fieldWidth: 540,
  viewHeight: 640,
};
const TICK = 1 / 60;

describe('a swaying descent', () => {
  it('keeps a ship placed at the edge of the field inside it until it has crossed the screen', () => {
    for (const offsetX of [-230, 230]) {
      const ref = { id: 'skim', offsetX } as const;
      const body = entryPoint(ref, ENV);
      const motion = createMotion(ref, ENV);
      let state = motion.step(body, TICK, ENV);
      while (state === 'moving' && body.y < ENV.viewHeight) {
        expect(body.x).toBeGreaterThanOrEqual(ENV.fieldLeft);
        expect(body.x).toBeLessThanOrEqual(ENV.fieldLeft + ENV.fieldWidth);
        state = motion.step(body, TICK, ENV);
      }
      expect(body.y).toBeGreaterThanOrEqual(ENV.viewHeight);
    }
  });
});
