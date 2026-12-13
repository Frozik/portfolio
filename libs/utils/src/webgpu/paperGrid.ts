import { SCENE_BACKGROUND_HEX } from './backgroundColor';

const PERCENT = 100;

/** The exercise-book grid over the scene background, drawn by WebGPU scenes and CSS pages alike. */
export const PAPER_GRID = {
  color: '#8FA6C4',
  alpha: 0.07,
  width: 1,
  size: 24,
} as const;

const lineColor = `color-mix(in srgb, ${PAPER_GRID.color} ${PAPER_GRID.alpha * PERCENT}%, transparent)`;
const line = `${lineColor} ${PAPER_GRID.width}px, transparent ${PAPER_GRID.width}px`;

/** `PAPER_GRID` as inline CSS, so pages around a scene sit on the same paper. */
export const PAPER_GRID_BACKGROUND_STYLE = {
  backgroundColor: SCENE_BACKGROUND_HEX,
  backgroundImage: `linear-gradient(to right, ${line}), linear-gradient(to bottom, ${line})`,
  backgroundSize: `${PAPER_GRID.size}px ${PAPER_GRID.size}px`,
} as const;
