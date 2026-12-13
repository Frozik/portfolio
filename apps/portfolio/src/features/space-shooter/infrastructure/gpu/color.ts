import type { Rgb } from './instance-writer';

/** A `#rrggbb` colour as 0..1 channels for the shaders. */
export function rgbOf(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16);
  return { r: ((value >> 16) & 255) / 255, g: ((value >> 8) & 255) / 255, b: (value & 255) / 255 };
}
