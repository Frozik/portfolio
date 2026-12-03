import { scrubStep } from './unit-scrub';

const MINUTES_DIAL = 60;
const THOUSANDTHS_DIAL = 1000;
const SLOW_MOVE_MS = 100;
const FAST_MOVE_MS = 5;

function stepsOf(deltaY: number, elapsedMs: number, dialSize: number): number {
  return scrubStep(0, deltaY, elapsedMs, dialSize).steps;
}

describe('scrubbing a unit with the pointer', () => {
  it('steps up when the pointer moves up and down when it moves down', () => {
    expect(stepsOf(-12, SLOW_MOVE_MS, MINUTES_DIAL)).toBe(2);
    expect(stepsOf(12, SLOW_MOVE_MS, MINUTES_DIAL)).toBe(-2);
  });

  it('carries the travel short of a step into the next move', () => {
    const first = scrubStep(0, -4, SLOW_MOVE_MS, MINUTES_DIAL);
    expect(first.steps).toBe(0);
    expect(scrubStep(first.remainder, -4, SLOW_MOVE_MS, MINUTES_DIAL).steps).toBe(1);
  });

  it('steps further for the same distance the faster it is covered', () => {
    expect(stepsOf(-30, FAST_MOVE_MS, THOUSANDTHS_DIAL)).toBeGreaterThan(
      stepsOf(-30, SLOW_MOVE_MS, THOUSANDTHS_DIAL) * 10
    );
  });

  it('lets a fast flick cross more of a large dial than of a small one', () => {
    expect(stepsOf(-30, FAST_MOVE_MS, THOUSANDTHS_DIAL)).toBeGreaterThan(
      stepsOf(-30, FAST_MOVE_MS, MINUTES_DIAL)
    );
  });
});
