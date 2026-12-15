import { assertNever } from '@frozik/utils/assert/assertNever';
import { times } from 'lodash-es';

import type { BossId } from '../bosses/bosses';
import type { Element } from '../content/elements';
import type { EnemyId } from '../content/enemies';
import type { FormationRef } from '../content/formations';
import type { MountId } from '../content/mounts';
import type { MovementRef } from '../content/movements';
import type { MusicId } from '../content/music';
import type { TerrainThemeId } from '../content/terrain-themes';
import type { TurretId } from '../content/turrets';
import type {
  GroundPlacement,
  LevelDefinition,
  LevelId,
  SectorNumber,
  WaveDefinition,
} from '../level/level-definition';

/** How a sector's ships come: which, how many and in what shape. */
interface Squad {
  readonly enemy: EnemyId;
  readonly count: number;
  readonly formation: FormationRef;
  readonly movement?: MovementRef;
}

/** Where a sector's turrets stand: on a mount on the ground, or on rocks anchored in space. */
type TurretBase =
  | { readonly kind: 'mount'; readonly mount: MountId }
  | { readonly kind: 'anchored' };

/** Everything that sets one sector apart; the builder lays its four levels out from it. */
export interface SectorSpec {
  readonly sector: SectorNumber;
  readonly theme: TerrainThemeId;
  readonly element: Element;
  readonly music: MusicId;
  readonly base: TurretBase;
  /** The sector's own ships, in the order it introduces them: two in level one, two in level two. */
  readonly squads: readonly [Squad, Squad, Squad, Squad];
  /** Light ships that come in flocks between the beats: the sector's own first, then older ones. */
  readonly flocks: readonly [Squad, ...Squad[]];
  /** Ships met in earlier sectors, mixed in for numbers. */
  readonly veterans: readonly Squad[];
  /** The sector's own turrets: the first comes in level one, the second in level two. */
  readonly turrets: readonly [TurretId, TurretId];
  readonly veteranTurrets: readonly TurretId[];
  readonly miniBoss: BossId;
  readonly boss: BossId;
  readonly hazards?: LevelDefinition['hazards'];
  /** The level the sector boss opens; none for the last sector built. */
  readonly next?: LevelId;
}

type Slot = 1 | 2 | 3 | 4;

const TRACK_LENGTH: Readonly<Record<Slot, number>> = { 1: 6600, 2: 6800, 3: 7000, 4: 7200 };
const TRACK_SPEED = 40;
/** Seconds of quiet flight before the first wave, so the pilot settles in. */
const OPENING_SECONDS = 4.5;
const BOSS_FROM_END = 1000;
const FIRST_WAVE = OPENING_SECONDS * TRACK_SPEED;
const QUIET_BEFORE_BOSS = 500;
const TURRET_START = 900;
const TURRET_STEP = 420;
const FIELD_WIDTH = 540;
/** A pair of guns needs this much room between them, or one gun stands alone. */
const PAIR_ROOM = 120;
const TURRET_COLUMNS = [120, 420, 270, 160, 380] as const;
/** Rescue pods sit between gun rows, so the two never crowd each other. */
const RESCUE_PODS = [
  { row: 1.5, x: 300 },
  { row: 4.5, x: 90 },
  { row: 7.5, x: 450 },
] as const;
/** Each new beat a squad of the sector's own takes the stage alone before they mix. */
const SOLO_BEATS = 3;

/** How much more crowded each sector is than the one before. */
const GROWTH = { crowd: 0.02, crowdPerSlot: 0.03, spacing: 4 } as const;
const SPACING = { first: 400, least: 260 } as const;

interface Pace {
  readonly crowd: number;
  readonly spacing: number;
}

function paceOf(sector: SectorNumber, slot: Slot): Pace {
  const step = sector - 1;
  return {
    crowd: 1 + GROWTH.crowd * step + GROWTH.crowdPerSlot * (slot - 1),
    spacing: Math.max(SPACING.least, SPACING.first - GROWTH.spacing * step),
  };
}

/** The squads a level calls on, beat by beat: the new ones alone first, then everything mixed. */
function beatsOf(spec: SectorSpec, slot: Slot, count: number): readonly Squad[] {
  const [first, second, third, fourth] = spec.squads;
  const mixed = [first, second, third, fourth, ...spec.veterans];
  const solo = (squad: Squad): readonly Squad[] => times(SOLO_BEATS, () => squad);
  const opening: readonly Squad[] =
    slot === 1
      ? [...solo(first), ...solo(second)]
      : slot === 2
        ? [...solo(third), ...solo(fourth)]
        : [];
  const rotation = slot === 1 ? [first, second, ...spec.veterans] : mixed;
  return Array.from({ length: count }, (_, index) =>
    index < opening.length ? opening[index] : rotation[(index - opening.length) % rotation.length]
  );
}

function wavesOf(spec: SectorSpec, slot: Slot, lastAt: number, pace: Pace): WaveDefinition[] {
  const count = Math.floor((lastAt - FIRST_WAVE) / pace.spacing) + 1;
  const partners = [...spec.squads, ...spec.veterans];
  const introductions = slot === 1 || slot === 2 ? [0, SOLO_BEATS] : [];
  return beatsOf(spec, slot, count).flatMap((squad, index) => {
    const at = FIRST_WAVE + index * pace.spacing;
    const wave = (id: string, of: Squad, from = at, flock = false): WaveDefinition => ({
      id,
      trigger: { at: from },
      enemy: of.enemy,
      count: Math.max(1, Math.round(of.count * pace.crowd)),
      formation: of.formation,
      movement: of.movement,
      ...(flock ? { flock } : {}),
    });
    const flock = spec.flocks[index % spec.flocks.length];
    const between = index > 0 ? [wave(`f${index}`, flock, at - pace.spacing / 2, true)] : [];
    if (introductions.includes(index)) {
      return [...between, wave(`w${index}`, squad)];
    }
    const others = partners.filter(other => other.enemy !== squad.enemy);
    const partner = others[index % others.length];
    return [...between, wave(`w${index}`, squad), wave(`w${index}b`, partner)];
  });
}

/** The turrets of a level, in turn: the new ones first, older guns between them. */
function turretsOf(spec: SectorSpec, slot: Slot): readonly TurretId[] {
  const [first, second] = spec.turrets;
  const older = spec.veteranTurrets;
  switch (slot) {
    case 1:
      return [first, first, ...older.slice(0, 1)];
    case 2:
      return [second, first, second, ...older.slice(0, 1)];
    case 3:
    case 4:
      return [first, second, ...older];
    default:
      return assertNever(slot);
  }
}

function groundOf(spec: SectorSpec, slot: Slot, lastAt: number): GroundPlacement[] {
  const pool = turretsOf(spec, slot);
  const turrets: GroundPlacement[] = [];
  const gunAt = (at: number, x: number, turret: TurretId, index: number): GroundPlacement =>
    spec.base.kind === 'mount'
      ? { kind: 'turret', at, x, turret, mount: spec.base.mount }
      : {
          kind: 'anchored-asteroid',
          at,
          x,
          radius: 22,
          anchor: index % 2 === 0 ? 'clamps' : 'thrusters',
          turret,
        };
  for (let index = 0, at = TURRET_START; at < lastAt; index++, at += TURRET_STEP) {
    const turret = pool[index % pool.length];
    const x = TURRET_COLUMNS[index % TURRET_COLUMNS.length];
    turrets.push(gunAt(at, x, turret, index));
    const mirror = FIELD_WIDTH - x;
    if (index % 2 === 1 && Math.abs(mirror - x) >= PAIR_ROOM) {
      turrets.push(gunAt(at, mirror, pool[(index + 1) % pool.length], index + 1));
    }
  }
  const pods = RESCUE_PODS.map((pod, index): GroundPlacement => ({
    kind: 'rescue-pod',
    at: TURRET_START + pod.row * TURRET_STEP,
    x: pod.x,
    people: 2 + index,
  }));
  return [...turrets, ...pods].sort((left, right) => left.at - right.at);
}

function levelOf(spec: SectorSpec, slot: Slot): LevelDefinition {
  const { sector } = spec;
  const length = TRACK_LENGTH[slot];
  const bossAt = length - BOSS_FROM_END;
  const encounter = slot === 3 ? spec.miniBoss : slot === 4 ? spec.boss : undefined;
  const lastAt = encounter === undefined ? length - QUIET_BEFORE_BOSS : bossAt - QUIET_BEFORE_BOSS;
  const pace = paceOf(sector, slot);
  const next: readonly LevelId[] =
    slot < 4 ? [`S${sector}-L${slot + 1}`] : spec.next === undefined ? [] : [spec.next];
  return {
    id: `S${sector}-L${slot}`,
    sector,
    slot,
    titleKey: `s${sector}l${slot}`,
    seed: sector * 1000 + slot * 100 + 1,
    lives: 3,
    respawnInvulnerability: 2.5,
    homingSeconds: Math.max(15, 30 - 1.5 * (sector - 1)),
    salvoMissiles: 4,
    specialDropChance: 0.35,
    specialCharges: { shield: 1, missiles: 1, ring: 1 },
    music: spec.music,
    element: spec.element,
    field: { width: 540 },
    view: { width: 360, height: 640 },
    track: { length, speed: TRACK_SPEED },
    terrain: [{ from: 0, to: length, theme: spec.theme }],
    hazards: spec.hazards ?? [],
    ground: groundOf(spec, slot, lastAt),
    pickups: [
      { at: 2000, x: 270, pickup: 'boost' },
      { at: 4400, x: 270, pickup: slot % 2 === 0 ? 'charge:missiles' : 'charge:shield' },
    ],
    waves: wavesOf(spec, slot, lastAt, pace),
    events: encounter === undefined ? [] : [{ kind: 'warning', at: bossAt - 350 }],
    boss: encounter === undefined ? undefined : { boss: encounter, at: bossAt, outroSeconds: 5 },
    next,
  };
}

/** A sector's four levels: two that bring in its ships and guns, a mini-boss, the sector boss. */
export function sectorLevels(spec: SectorSpec): readonly LevelDefinition[] {
  return ([1, 2, 3, 4] as const).map(slot => levelOf(spec, slot));
}
