/** One loop of an animation baked into the atlas: so many pictures over so many seconds. */
export interface Animation {
  readonly frames: number;
  readonly period: number;
}

export const STILL: Animation = { frames: 1, period: 1 };
export const loopOf = (frames: number, angularSpeed: number): Animation => ({
  frames,
  period: (Math.PI * 2) / angularSpeed,
});

export const frameOf = (animation: Animation, time: number): number => {
  const loop = time / animation.period;
  return Math.floor((loop - Math.floor(loop)) * animation.frames);
};

export const timeOf = (animation: Animation, frame: number): number =>
  (frame / animation.frames) * animation.period;
