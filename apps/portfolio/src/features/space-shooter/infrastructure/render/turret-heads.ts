import type { TurretId } from '../../domain/content/turrets';
import type { Materials } from './metal-art';
import { BELT_TURRET_HEADS, type TurretPainter } from './turret-art';
import { FLEET_TURRET_HEADS } from './turrets-fleet';
import { ICE_TURRET_HEADS } from './turrets-ice';
import { JUNGLE_TURRET_HEADS } from './turrets-jungle';
import { LAVA_TURRET_HEADS } from './turrets-lava';
import { MARS_TURRET_HEADS } from './turrets-mars';
import { MOON_TURRET_HEADS } from './turrets-moon';
import { NEBULA_TURRET_HEADS } from './turrets-nebula';
import { STATION_TURRET_HEADS } from './turrets-station';
import { VOID_TURRET_HEADS } from './turrets-void';

const TURRET_HEADS: Readonly<Record<TurretId, TurretPainter>> = {
  ...BELT_TURRET_HEADS,
  ...MARS_TURRET_HEADS,
  ...NEBULA_TURRET_HEADS,
  ...MOON_TURRET_HEADS,
  ...ICE_TURRET_HEADS,
  ...STATION_TURRET_HEADS,
  ...LAVA_TURRET_HEADS,
  ...JUNGLE_TURRET_HEADS,
  ...FLEET_TURRET_HEADS,
  ...VOID_TURRET_HEADS,
};

/** A gun head at rest, barrels down the screen; the renderer turns it to its aim. */
export function paintTurretHead(
  ctx: CanvasRenderingContext2D,
  materials: Materials,
  turret: TurretId
): void {
  TURRET_HEADS[turret](ctx, materials);
}
