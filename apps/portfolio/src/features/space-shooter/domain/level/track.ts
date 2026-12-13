import { clamp, isNil } from 'lodash-es';

import type { TerrainThemeId } from '../content/terrain-themes';
import type { Distance, DurationSeconds, FieldUnits } from '../units';
import type { FieldDefinition, TerrainSegment, TrackDefinition } from './level-definition';

interface Ramp {
  readonly at: number;
  readonly value: number;
  readonly over: number;
}

/** A value that holds, then ramps linearly to the next set point over a stretch of track. */
function rampedValue(initial: number, ramps: readonly Ramp[], distance: Distance): number {
  let value = initial;
  for (const ramp of ramps) {
    if (distance <= ramp.at) {
      break;
    }
    const share = ramp.over <= 0 ? 1 : clamp((distance - ramp.at) / ramp.over, 0, 1);
    value += (ramp.value - value) * share;
  }
  return value;
}

export function trackSpeedAt(track: TrackDefinition, distance: Distance): number {
  const ramps = (track.speedChanges ?? []).map(change => ({
    at: change.at,
    value: change.speed,
    over: change.over,
  }));
  return rampedValue(track.speed, ramps, distance);
}

export function fieldWidthAt(field: FieldDefinition, distance: Distance): FieldUnits {
  const ramps = (field.widthChanges ?? []).map(change => ({
    at: change.at,
    value: change.width,
    over: change.over,
  }));
  return rampedValue(field.width, ramps, distance);
}

/** The world column `[left, right]` open at a point of the track, in the base-width frame. */
export function fieldSpanAt(
  field: FieldDefinition,
  distance: Distance
): readonly [FieldUnits, FieldUnits] {
  const width = fieldWidthAt(field, distance);
  const margin = (field.width - width) / 2;
  return [margin, margin + width];
}

const INTEGRATION_STEP = 10;

/** Seconds the camera needs to cover the track from its start to `distance`. */
export function timeAtDistance(track: TrackDefinition, distance: Distance): DurationSeconds {
  let elapsed = 0;
  for (let position = 0; position < distance; position += INTEGRATION_STEP) {
    const step = Math.min(INTEGRATION_STEP, distance - position);
    elapsed += step / trackSpeedAt(track, position + step / 2);
  }
  return elapsed;
}

export function themeAt(
  terrain: readonly TerrainSegment[],
  distance: Distance
): TerrainThemeId | undefined {
  const inside = terrain.find(segment => distance >= segment.from && distance < segment.to);
  if (!isNil(inside)) {
    return inside.theme;
  }
  return distance < 0 ? terrain.at(0)?.theme : terrain.at(-1)?.theme;
}
