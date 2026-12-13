import type { Materials } from '../render/metal-art';
import concreteUrl from './materials/concrete.webp';
import paintUrl from './materials/paint.webp';
import stoneUrl from './materials/stone.webp';
import treadUrl from './materials/tread.webp';

async function bitmapOf(url: string): Promise<ImageBitmap> {
  const response = await fetch(url);
  return createImageBitmap(await response.blob());
}

/**
 * The scanned materials enemies and buildings are baked from: CC0 scans from Poly Haven
 * (polyhaven.com) — worn paint, tread plate, concrete, cliff rock — lit from their normal maps.
 */
export async function loadMaterials(): Promise<Materials> {
  const [paint, tread, concrete, stone] = await Promise.all(
    [paintUrl, treadUrl, concreteUrl, stoneUrl].map(bitmapOf)
  );
  return { paint, tread, concrete, stone };
}

export function closeMaterials(materials: Materials): void {
  for (const bitmap of Object.values(materials)) {
    bitmap.close();
  }
}
