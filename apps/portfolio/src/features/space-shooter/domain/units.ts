/** Track distance from the level start, in field units; the camera covers it at the track speed. */
export type Distance = number;

/** Horizontal or vertical extent on the field, in field units (the reference window is 360 × 640). */
export type FieldUnits = number;

export type DurationSeconds = number;

/** A point relative to the play area: x is a share of the world width, y a share of the window height. */
export type NormalizedPoint = readonly [x: number, y: number];

export type Difficulty = 'normal' | 'hard' | 'insane' | 'nightmare';
