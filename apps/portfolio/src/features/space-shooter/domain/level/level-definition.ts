import type { BossId } from '../bosses/bosses';
import type { Element } from '../content/elements';
import type { EnemyId } from '../content/enemies';
import type { FormationRef } from '../content/formations';
import type { MountId } from '../content/mounts';
import type { MovementRef } from '../content/movements';
import type { MusicId } from '../content/music';
import type { PickupId } from '../content/pickups';
import type { StructureId } from '../content/structures';
import type { TerrainThemeId } from '../content/terrain-themes';
import type { TurretId } from '../content/turrets';
import type { WeaponSpec } from '../content/weapon';
import type { SpecialKind } from '../hangar/loadout';
import type { Difficulty, Distance, DurationSeconds, FieldUnits } from '../units';

export type SectorNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type LevelId = `S${SectorNumber}-${string}`;
type LevelSlot = 1 | 2 | 3 | 4 | 'secret';

export interface FieldDefinition {
  readonly width: FieldUnits;
  /** The world narrows or widens symmetrically about its centre line. */
  readonly widthChanges?: readonly {
    readonly at: Distance;
    readonly width: FieldUnits;
    readonly over: Distance;
  }[];
}

interface ViewDefinition {
  readonly width: FieldUnits;
  readonly height: FieldUnits;
}

export interface TrackDefinition {
  readonly length: Distance;
  /** Field units per second. */
  readonly speed: number;
  /** Speed changes linearly over `over` units of track. */
  readonly speedChanges?: readonly {
    readonly at: Distance;
    readonly speed: number;
    readonly over: Distance;
  }[];
}

export interface TerrainSegment {
  readonly from: Distance;
  readonly to: Distance;
  readonly theme: TerrainThemeId;
}

interface Placed {
  /** Needed when a wave trigger refers to the object. */
  readonly id?: string;
  readonly at: Distance;
  readonly x: FieldUnits;
  readonly minDifficulty?: Difficulty;
}

export type GroundPlacement = Placed &
  (
    | {
        readonly kind: 'turret';
        readonly turret: TurretId;
        readonly mount: MountId;
        readonly weapons?: readonly WeaponSpec[];
      }
    | { readonly kind: 'structure'; readonly structure: StructureId }
    | {
        readonly kind: 'anchored-asteroid';
        readonly radius: FieldUnits;
        readonly anchor: 'thrusters' | 'clamps';
        readonly turret?: TurretId;
      }
    | { readonly kind: 'rescue-pod'; readonly people: number }
    | { readonly kind: 'hidden-target'; readonly opens: LevelId }
  );

type HazardDefinition =
  | {
      readonly kind: 'asteroid-field';
      readonly from: Distance;
      readonly to: Distance;
      /** Asteroids per 1000 units of track. */
      readonly density: number;
      readonly radius: readonly [min: FieldUnits, max: FieldUnits];
      readonly drift: readonly [min: number, max: number];
    }
  | {
      readonly kind: 'asteroid';
      readonly at: Distance;
      readonly x: FieldUnits;
      readonly radius: FieldUnits;
      readonly velocity: { readonly x: number; readonly y: number };
    };

interface PickupPlacement extends Placed {
  readonly pickup: PickupId;
}

export type Trigger =
  | { readonly at: Distance }
  | {
      /** A wave id or a ground object id. */
      readonly after: string;
      readonly when: 'spawned' | 'cleared' | 'gone';
      readonly delay: DurationSeconds;
    };

export interface WaveDefinition {
  readonly id: string;
  readonly trigger: Trigger;
  readonly enemy: EnemyId;
  readonly count: number;
  readonly formation: FormationRef;
  readonly movement?: MovementRef;
  readonly weapons?: readonly WeaponSpec[];
  /** Positions inside the wave that carry a power boost. */
  readonly carriers?: readonly number[];
  readonly chainBonus?: boolean;
  /** Light ships in their own numbers: the level's force neither thins nor grows the flock. */
  readonly flock?: boolean;
  readonly minDifficulty?: Difficulty;
}

export type HintId = 'move' | 'shield' | 'missiles' | 'ring' | 'boost' | 'barrier';

type LevelEvent =
  | { readonly kind: 'warning'; readonly at: Distance }
  | { readonly kind: 'hint'; readonly at: Distance; readonly hint: HintId }
  | { readonly kind: 'grant'; readonly at: Distance; readonly pickup: PickupId };

export interface BossEncounter {
  readonly boss: BossId;
  readonly at: Distance;
  /** Seconds after the boss falls to gather what it dropped before the ship flies off. */
  readonly outroSeconds: DurationSeconds;
}

export interface LevelDefinition {
  readonly id: LevelId;
  readonly sector: SectorNumber;
  readonly slot: LevelSlot;
  readonly titleKey: string;
  readonly seed: number;
  readonly lives: number;
  /** How long the ship blinks after losing a life; enemy shots pass through it meanwhile. */
  readonly respawnInvulnerability: DurationSeconds;
  /** How long an enemy homing missile keeps turning towards the ship; then it flies straight on. */
  readonly homingSeconds: DurationSeconds;
  /** Homing missiles one press of the missiles special launches. */
  readonly salvoMissiles: number;
  /** Chance, 0…1, that a tough enemy drops a charge of a special: shield, missiles or ring. */
  readonly specialDropChance: number;
  /** Charges of each special the level hands out on top of the bought ones; they are spent first. */
  readonly specialCharges: Readonly<Record<SpecialKind, number>>;
  readonly music: MusicId;
  /** What the level's guns fire: the colour of shots and beams, and what beams leave behind. */
  readonly element?: Element;
  readonly field: FieldDefinition;
  readonly view: ViewDefinition;
  readonly track: TrackDefinition;
  readonly terrain: readonly TerrainSegment[];
  readonly ground: readonly GroundPlacement[];
  readonly hazards: readonly HazardDefinition[];
  readonly waves: readonly WaveDefinition[];
  readonly events: readonly LevelEvent[];
  readonly pickups: readonly PickupPlacement[];
  /** The level's finale: the track holds while it fights, and the level ends a little after it falls. */
  readonly boss?: BossEncounter;
  readonly next: readonly LevelId[];
  /** A boss-arena rehearsal: always open, it pays nothing and leaves no record. */
  readonly practice?: boolean;
  /** Multiplies the health of the level's enemy ships; later sectors are tougher. */
  readonly toughness?: number;
  /** The health of each of the level's guns, in place of the catalogue's. */
  readonly turretHealth?: number;
}
