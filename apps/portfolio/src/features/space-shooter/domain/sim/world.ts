import type { Random } from '@frozik/utils/math/random';

import type { BossSpec, PartRole } from '../bosses/boss-definition';
import type { DropTableId } from '../content/drop-tables';
import type { Element, ScarKind } from '../content/elements';
import type { BeamTint } from '../content/fire-pattern-spec';
import type { PickupId } from '../content/pickups';
import type { ProjectileTint } from '../content/projectile-spec';
import type { ProjectileId } from '../content/projectiles';
import type { TurretId } from '../content/turrets';
import type { FrontWeaponKind } from '../hangar/front-weapons';
import type { Loadout, SpecialKind } from '../hangar/loadout';
import type { GroundPlacement, HintId, LevelDefinition } from '../level/level-definition';
import type { FieldUnits } from '../units';
import type { ProgramMotion } from './boss-program';
import type { ChargePool } from './charges';
import type { CheatCode } from './cheat-code';
import type { WeaponState } from './enemy-fire';
import type { Motion } from './motion';

/*
 * The world is the one mutable corner of the domain: the fixed 60 Hz tick advances it in place
 * instead of rebuilding hundreds of shots per tick, and the renderer reads it between ticks.
 * x is in world units across the field, y in window units from its top edge, pointing down.
 */

interface Body {
  x: number;
  y: number;
  readonly radius: FieldUnits;
}

export interface Hittable extends Body {
  hp: number;
  readonly maxHp: number;
  hitFlash: number;
  alive: boolean;
}

export interface AirUnit extends Hittable {
  readonly id: number;
  readonly look: string;
  readonly waveId: string | undefined;
  readonly credits: number;
  readonly drops: DropTableId;
  readonly carrier: boolean;
  readonly frontArmor: number;
  readonly motion: Motion;
  readonly weapons: WeaponState[];
  /** Air units count for the kill medal; detached boss parts do not. */
  readonly counted: boolean;
  /** Multiplies the damage of its shots: a boss part flying on its own keeps the boss's. */
  readonly firepower: number;
  /** Whether it can blend into the ground, and how closely it matches it now, 0…1. */
  readonly hides: boolean;
  camouflage: number;
  gone: boolean;
}

export interface GroundUnit extends Hittable {
  readonly id: number;
  readonly index: number;
  readonly destructible: boolean;
  readonly placement: GroundPlacement;
  readonly turret: TurretId | undefined;
  readonly weapons: WeaponState[];
  /** Turret head angle, radians; 0 points down the screen. */
  aim: number;
  rescueProgress: number;
  rescued: boolean;
  gone: boolean;
}

interface Asteroid extends Hittable {
  vx: number;
  vy: number;
  rotation: number;
  readonly spin: number;
  readonly seed: number;
}

export interface EnemyShot extends Body {
  readonly projectile: ProjectileId;
  readonly tint: ProjectileTint;
  /** The level's element, handed on to the pieces the shot bursts into. */
  readonly element: Element | undefined;
  /** Multiplies the projectile's damage; set by the gun that fired it. */
  readonly damageScale: number;
  /** How long a rocket homes in: the gun's own time or the level's. */
  readonly homingSeconds: number;
  vx: number;
  vy: number;
  age: number;
  dead: boolean;
}

/** A mark a beam left on the ground; it rides down with the ground and fades. */
interface Scar {
  readonly kind: ScarKind;
  readonly x: number;
  /** Where on the track it lies, so it scrolls with the ground. */
  readonly at: number;
  y: number;
  age: number;
}

/** The gun a beam comes out of: an air or ground unit, or a part of the boss. */
export type BeamOwner =
  | { readonly kind: 'unit'; readonly id: number }
  | { readonly kind: 'boss-part'; readonly partId: string };

export interface EnemyBeam {
  readonly owner: BeamOwner;
  /** Where the beam leaves its owner, from the owner's centre. */
  readonly muzzleX: number;
  readonly muzzleY: number;
  /** Seconds until the beam lays its next line of marks on the ground. */
  scarTimer: number;
  readonly tint: BeamTint;
  x: number;
  y: number;
  angle: number;
  readonly sweep: number;
  readonly width: FieldUnits;
  readonly damagePerSecond: number;
  readonly telegraph: number;
  readonly duration: number;
  age: number;
}

/** A spreading arc of force; it strikes the ship once as it sweeps past. */
export interface EnemyWave {
  readonly x: number;
  readonly y: number;
  radius: number;
  readonly speed: number;
  readonly width: FieldUnits;
  /** Radians from straight down to the middle of the arc, and half its width. */
  readonly angle: number;
  readonly arcHalf: number;
  readonly damage: number;
  readonly reach: FieldUnits;
  /** Seconds the ship loses its controls when the wave strikes it; EMP rings only. */
  readonly stun: number;
  struck: boolean;
}

export interface PlayerShot extends Body {
  /** The front weapon that fired it, or the missiles and ring specials. */
  readonly kind: FrontWeaponKind | 'rear' | 'missile' | 'ring';
  vx: number;
  vy: number;
  readonly damage: number;
  readonly x0: number;
  readonly phase: number;
  /** Radians per second a ring shot turns around the ship, clockwise positive; other shots fly straight. */
  readonly spin: number;
  age: number;
  dead: boolean;
}

export interface Pickup extends Body {
  readonly pickup: PickupId;
  vx: number;
  vy: number;
  age: number;
  pulled: boolean;
  taken: boolean;
}

export interface BossPartState extends Hittable {
  readonly partId: string;
  readonly role: PartRole;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly shieldedBy: readonly string[];
  readonly credits: number;
  /** The radius at the boss's normal size; the boss's scale sets the current one. */
  readonly baseRadius: FieldUnits;
  radius: FieldUnits;
  readonly deploysIn: number;
  readonly shedIn: number | undefined;
  readonly splits: number;
  readonly covers: string | undefined;
  readonly inside: boolean;
  attached: boolean;
}

export interface BossState extends Body {
  readonly spec: BossSpec;
  readonly parts: BossPartState[];
  phase: number;
  phaseTime: number;
  invulnerable: number;
  /** The boss's current size; it eases to each phase's own. */
  scale: number;
  /** How closely its skin matches the ground now, 0…1. */
  camouflage: number;
  motion: ProgramMotion;
  weapons: { readonly part: string; readonly state: WeaponState }[];
  spawnTimers: number[];
  defeated: boolean;
}

interface PlayerState {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  hull: number;
  barrier: number;
  /** Only after a respawn: hits do nothing while it lasts. */
  invulnerable: number;
  /** Seconds the ship still flashes from the last hit. */
  hitFlash: number;
  lives: number;
  fireCooldown: number;
  /** The front weapon in use, one of the loadout's arsenal. */
  weapon: FrontWeaponKind;
  /** Weapon levels lent by power boosts, and the seconds they have left. */
  boostLevels: number;
  boostTime: number;
  /** The most boost time there has been since the boosts began; the HUD gauge spans it. */
  boostPeak: number;
  readonly charges: Record<SpecialKind, ChargePool>;
  shieldTime: number;
  magnetTime: number;
  /** Seconds left while an EMP has numbed the controls. */
  stunned: number;
  /** Seconds left while frost slows the ship. */
  chilled: number;
}

export type SimEvent =
  | {
      readonly kind: 'explosion';
      readonly x: number;
      readonly y: number;
      readonly size: 'small' | 'medium' | 'large';
    }
  | { readonly kind: 'hit'; readonly x: number; readonly y: number }
  | { readonly kind: 'debris'; readonly x: number; readonly y: number; readonly strength: number }
  | { readonly kind: 'pickup'; readonly pickup: PickupId; readonly x: number; readonly y: number }
  | { readonly kind: 'player-hit'; readonly barrier: boolean }
  | { readonly kind: 'life-lost' }
  | { readonly kind: 'rescue'; readonly x: number; readonly y: number }
  | { readonly kind: 'special'; readonly special: SpecialKind }
  | { readonly kind: 'hint'; readonly hint: HintId }
  | { readonly kind: 'warning' }
  | { readonly kind: 'boss-phase'; readonly phase: number }
  | { readonly kind: 'boss-defeated' }
  | { readonly kind: 'stunned' }
  | { readonly kind: 'player-fire' }
  | { readonly kind: 'enemy-fire' };

interface WaveProgress {
  readonly units: AirUnit[];
  pending: number;
}

interface ScheduledSpawn {
  readonly at: number;
  readonly spawn: () => void;
}

interface RunStats {
  enemiesTotal: number;
  enemiesKilled: number;
  podsTotal: number;
  podsRescued: number;
  hullDamaged: boolean;
  credits: number;
  secretFound: boolean;
  /** A cheat code was used: the sortie counts only as a clear, with no pay and no medals. */
  cheated: boolean;
}

export interface PlayerInput {
  /** Movement of the aim point since the last tick, in window units. */
  readonly moveX: number;
  readonly moveY: number;
  readonly special: SpecialKind | undefined;
  /** A weapon to switch to, the next one in the arsenal, or the one at a slot of the arsenal. */
  readonly weapon?: WeaponChoice;
  readonly cheat?: CheatCode;
}

export type WeaponChoice = FrontWeaponKind | 'next' | { readonly slot: number };

/** The world rows the screen shows: a screen taller than the window shows the world above and below it. */
export interface Sight {
  readonly top: number;
  readonly bottom: number;
}

/** `departing`: the level is done and the ship is flying out of the window. */
type WorldStatus = 'playing' | 'departing' | 'cleared' | 'failed';

export interface World {
  readonly level: LevelDefinition;
  /** A cheat may swap it for the rest of the sortie. */
  loadout: Loadout;
  readonly random: Random;
  time: number;
  scroll: number;
  cameraX: number;
  sight: Sight;
  status: WorldStatus;
  nextId: number;
  readonly player: PlayerState;
  air: AirUnit[];
  ground: GroundUnit[];
  asteroids: Asteroid[];
  enemyShots: EnemyShot[];
  enemyBeams: EnemyBeam[];
  scars: Scar[];
  enemyWaves: EnemyWave[];
  playerShots: PlayerShot[];
  pickups: Pickup[];
  boss: BossState | undefined;
  /** When the boss fell, in sortie seconds; the level ends its outro later. */
  bossDefeatedAt: number | undefined;
  readonly waves: Map<string, WaveProgress>;
  /** When a wave's `after` trigger first came true, by wave id. */
  readonly triggerReadyAt: Map<string, number>;
  scheduled: ScheduledSpawn[];
  readonly spawnedGround: Set<number>;
  /** Ground objects that left the world, by placement index: `true` if destroyed first. */
  readonly departedGround: Map<number, boolean>;
  readonly firedEvents: Set<number>;
  readonly spawnedHazards: Set<number>;
  readonly spawnedPickups: Set<number>;
  /** Track distance of the next asteroid each asteroid field releases, by hazard index. */
  readonly nextFieldAsteroid: Map<number, number>;
  bossArrived: boolean;
  readonly stats: RunStats;
  events: SimEvent[];
}
