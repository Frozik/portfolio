import { assertNever } from '@frozik/utils/assert/assertNever';

import type { EnemyId } from '../content/enemies';
import type { FormationRef } from '../content/formations';
import type { MovementRef } from '../content/movements';
import type { MusicId } from '../content/music';
import type { WeaponSpec } from '../content/weapon';
import type { DurationSeconds, FieldUnits, NormalizedPoint } from '../units';

/**
 * One step of a boss (or detached part) program; a program loops until its phase ends. A
 * `shielded` move raises the boss's shield, when its phase has one; in a `camouflaged` one its
 * skin takes on the colours of the ground, as long as it keeps still enough, and it holds its fire
 * until it drops the disguise just before the move ends.
 */
export type BossMove = { readonly shielded?: boolean; readonly camouflaged?: boolean } & (
  | { readonly kind: 'glide'; readonly to: NormalizedPoint; readonly duration: DurationSeconds }
  | {
      readonly kind: 'strafe';
      readonly amplitude: number;
      readonly period: DurationSeconds;
      readonly duration: DurationSeconds;
    }
  | { readonly kind: 'track-player'; readonly speed: number; readonly duration: DurationSeconds }
  | {
      /** Locks on to the player, flashes, then rams through that point with growing speed. */
      readonly kind: 'dash';
      readonly telegraph: DurationSeconds;
      readonly acceleration: number;
      readonly maxSpeed: number;
      readonly duration: DurationSeconds;
    }
  | {
      /** Fades out, warns where it will be, then comes out beside the player. */
      readonly kind: 'warp';
      readonly fade: DurationSeconds;
      readonly aim: DurationSeconds;
      /** Where it comes out from the player; x is mirrored to the side with more room. */
      readonly offset: { readonly x: FieldUnits; readonly y: FieldUnits };
    }
  | {
      /** The hull parts slide apart by `width`, bare what is inside for a while, then close. */
      readonly kind: 'split';
      readonly width: FieldUnits;
      /** Seconds to open and, at the end, to close again. */
      readonly open: DurationSeconds;
      readonly duration: DurationSeconds;
    }
  | { readonly kind: 'hold'; readonly duration: DurationSeconds }
);

/** How long one pass of the move lasts, warning and fades included. */
export function moveDuration(move: BossMove): DurationSeconds {
  switch (move.kind) {
    case 'dash':
      return move.telegraph + move.duration;
    case 'warp':
      return move.fade * 2 + move.aim;
    case 'glide':
    case 'strafe':
    case 'track-player':
    case 'split':
    case 'hold':
      return move.duration;
    default:
      return assertNever(move);
  }
}

/** A `hull` section is part of the boss's frame: it blocks shots and is never hurt. */
export type PartRole = 'core' | 'pod' | 'armor' | 'gun' | 'hull';

interface BossPart {
  readonly id: string;
  readonly role: PartRole;
  readonly offset: { readonly x: FieldUnits; readonly y: FieldUnits };
  readonly radius: FieldUnits;
  readonly hp: number;
  readonly credits: number;
  /** The part ignores damage while any of these parts still lives. */
  readonly shieldedBy?: readonly string[];
  /** The phase it slides out in; hidden and out of the fight before it. */
  readonly deploysIn?: number;
  /** The phase it breaks off in, falling away as wreckage. */
  readonly shedIn?: number;
  /** Which way the part slides when the hull splits: -1 to the left, 1 to the right. */
  readonly splits?: -1 | 1;
  /** The part it covers inside the hull; once that one is destroyed, this section stays shut. */
  readonly covers?: string;
  /** It sits inside the hull and is in the fight only while the hull is split open. */
  readonly inside?: boolean;
}

interface PartWeapon {
  readonly part: string;
  readonly weapon: WeaponSpec;
}

export type PhaseAction =
  | {
      /** The parts break off and fight on their own with this program and these guns. */
      readonly kind: 'detach';
      readonly parts: readonly string[];
      readonly program: readonly BossMove[];
      readonly weapons: readonly WeaponSpec[];
    }
  | {
      readonly kind: 'spawn';
      readonly enemy: EnemyId;
      readonly count: number;
      readonly formation: FormationRef;
      readonly movement: MovementRef;
      /** Repeats while the phase lasts; once at the phase start when absent. */
      readonly every?: DurationSeconds;
    };

/**
 * Every boss carries the same health, and every mini-boss its own — past the first sector, whose
 * bosses are lighter for a pilot who has only just begun.
 */
export const BOSS_HEALTH = { boss: 2000, 'mini-boss': 1500 } as const;

/** The usual boss shield: a third of a hit on the core or the hull gets through it. */
export const BOSS_SHIELD = 0.35;

export interface BossPhase {
  /** The phase ends when the core's health share falls to this value. */
  readonly untilHp: number;
  /** The boss's size in this phase; it grows or shrinks into it as the phase begins. */
  readonly scale?: number;
  /** The core's look in this phase, when the boss changes form. */
  readonly form?: BossForm;
  /** The share of a hit on the core or hull that gets through the shield in shielded moves. */
  readonly shield?: number;
  /** Field units per second the boss drags the ship towards itself, wherever it is. */
  readonly pull?: number;
  readonly invulnerableOnStart: DurationSeconds;
  readonly program: readonly BossMove[];
  readonly weapons: readonly PartWeapon[];
  readonly actions: readonly PhaseAction[];
}

/** How the core looks; a boss that changes form names a new one per phase. */
export type BossForm =
  | 'hive'
  | 'sentinel'
  | 'ram'
  | 'hunter'
  | 'chameleon-fighter'
  | 'borer'
  | 'mother-jelly'
  | 'citadel'
  | 'iceberg'
  | 'icebreaker'
  | 'foreman'
  | 'harvester'
  | 'golem'
  | 'volcano'
  | 'root-hive'
  | 'mother-bud'
  | 'mother-bloom'
  | 'twins'
  | 'flagship'
  | 'warden'
  | 'devourer'
  | 'devourer-maw';

export interface BossSpec {
  readonly tier: 'mini-boss' | 'boss';
  /** The core's look, unless a phase names another. */
  readonly form: BossForm;
  /** Its nose follows the player between moves instead of pointing down the screen. */
  readonly facesPlayer?: boolean;
  readonly music: MusicId;
  /** Where the boss appears from, before its first phase program takes over. */
  readonly entry: NormalizedPoint;
  readonly parts: readonly BossPart[];
  readonly phases: readonly BossPhase[];
  /** Credits it scatters as coins when it falls, on top of what its parts drop. */
  readonly hoard: number;
}
