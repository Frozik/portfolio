import type { TerrainThemeId } from '../../domain/content/terrain-themes';
import duneDesertUrl from './surfaces/dune-desert.webp';
import fleetHullUrl from './surfaces/fleet-hull.webp';
import iceMoonUrl from './surfaces/ice-moon.webp';
import lavaWorldGlowUrl from './surfaces/lava-world-glow.webp';
import lavaWorldUrl from './surfaces/lava-world.webp';
import lunarPlainUrl from './surfaces/lunar-plain.webp';
import miningOutpostUrl from './surfaces/mining-outpost.webp';
import mossyHighlandsUrl from './surfaces/mossy-highlands.webp';

const SURFACE_SIZE = 1024;

/**
 * A planet surface under the playfield. The pictures are CC0 scans from Poly Haven
 * (polyhaven.com), lit from their normal maps and graded dark offline so the neon stays on top.
 */
interface SurfaceSpec {
  readonly url: string;
  /** Field units one copy of the texture covers. */
  readonly tile: number;
  /** Lava in the cracks, added over the texture with a slow pulse. */
  readonly glows?: boolean;
  /** The outpost's conveyor and lamps are painted over it. */
  readonly conveyor?: boolean;
  /** Multiplies the texture, so one scan can serve two worlds. */
  readonly tint?: readonly [number, number, number];
}

const SURFACES: Readonly<Partial<Record<TerrainThemeId, SurfaceSpec>>> = {
  'mining-outpost': { url: miningOutpostUrl, tile: 420, conveyor: true },
  'ice-moon': { url: iceMoonUrl, tile: 460 },
  'fleet-hull': { url: fleetHullUrl, tile: 360 },
  'lava-world': { url: lavaWorldUrl, tile: 420, glows: true },
  'lunar-plain': { url: lunarPlainUrl, tile: 520 },
  'dune-desert': { url: duneDesertUrl, tile: 460 },
  'mossy-highlands': { url: mossyHighlandsUrl, tile: 480 },
  mars: { url: duneDesertUrl, tile: 520, tint: [1.2, 0.55, 0.4] },
  'alien-jungle': { url: mossyHighlandsUrl, tile: 420, tint: [0.55, 1, 1.3] },
};

const NO_TINT = [1, 1, 1] as const;

const THEMES_WITH_SURFACE = Object.keys(SURFACES) as readonly TerrainThemeId[];
/** Each scan is loaded once, however many themes paint with it. */
const SURFACE_URLS = [...new Set(THEMES_WITH_SURFACE.map(theme => SURFACES[theme]?.url ?? ''))];

/** Whether a territory is a planet's ground (shadows fall on it) rather than open space. */
export function hasGround(theme: TerrainThemeId): boolean {
  return theme in SURFACES;
}

const SEGMENT_FLAG = { surface: 1, glow: 2, conveyor: 4, nebula: 8, void: 16 } as const;

/** How the terrain shader paints a theme: which texture layer, how big a tile, and what over it. */
export interface ThemeLook {
  readonly layer: number;
  readonly tile: number;
  readonly flags: number;
  readonly tint: readonly [number, number, number];
}

async function bitmapOf(url: string): Promise<ImageBitmap> {
  const response = await fetch(url);
  return createImageBitmap(await response.blob());
}

/** Every planet surface in one texture array, plus the lava glow as its last layer. */
export class SurfaceTextures {
  private constructor(readonly texture: GPUTexture) {}

  static async load(device: GPUDevice): Promise<SurfaceTextures> {
    const urls = [...SURFACE_URLS, lavaWorldGlowUrl];
    const bitmaps = await Promise.all(urls.map(bitmapOf));
    const texture = device.createTexture({
      size: [SURFACE_SIZE, SURFACE_SIZE, bitmaps.length],
      format: 'rgba8unorm',
      usage:
        GPUTextureUsage.TEXTURE_BINDING |
        GPUTextureUsage.COPY_DST |
        GPUTextureUsage.RENDER_ATTACHMENT,
    });
    bitmaps.forEach((bitmap, layer) => {
      device.queue.copyExternalImageToTexture(
        { source: bitmap },
        { texture, origin: [0, 0, layer], premultipliedAlpha: true },
        [SURFACE_SIZE, SURFACE_SIZE]
      );
      bitmap.close();
    });
    return new SurfaceTextures(texture);
  }

  get glowLayer(): number {
    return SURFACE_URLS.length;
  }

  lookOf(theme: TerrainThemeId): ThemeLook {
    if (theme === 'nebula') {
      return { layer: 0, tile: 1, flags: SEGMENT_FLAG.nebula, tint: NO_TINT };
    }
    if (theme === 'void') {
      return { layer: 0, tile: 1, flags: SEGMENT_FLAG.void, tint: NO_TINT };
    }
    const spec = SURFACES[theme];
    if (spec === undefined) {
      return { layer: 0, tile: 1, flags: 0, tint: NO_TINT };
    }
    return {
      layer: SURFACE_URLS.indexOf(spec.url),
      tile: spec.tile,
      tint: spec.tint ?? NO_TINT,
      flags:
        SEGMENT_FLAG.surface |
        (spec.glows === true ? SEGMENT_FLAG.glow : 0) |
        (spec.conveyor === true ? SEGMENT_FLAG.conveyor : 0),
    };
  }

  dispose(): void {
    this.texture.destroy();
  }
}
