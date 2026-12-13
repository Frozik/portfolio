import type { CSSProperties } from 'react';

import { STEREOMETRY_STYLES } from '../application/render/scene-styles';
import { resolveStyle } from '../application/render/style-resolver';

const PERCENT = 100;

const grid = resolveStyle(STEREOMETRY_STYLES, 'grid', []);
const lineColor = `color-mix(in srgb, ${grid.color} ${grid.alpha * PERCENT}%, transparent)`;
const line = `${lineColor} ${grid.width}px, transparent ${grid.width}px`;

/** The scene's exercise-book grid as CSS, so the pages around the canvas sit on the same paper. */
export const GRID_BACKGROUND_STYLE: CSSProperties = {
  backgroundColor: resolveStyle(STEREOMETRY_STYLES, 'background', []).color,
  backgroundImage: `linear-gradient(to right, ${line}), linear-gradient(to bottom, ${line})`,
  backgroundSize: `${grid.size}px ${grid.size}px`,
};
