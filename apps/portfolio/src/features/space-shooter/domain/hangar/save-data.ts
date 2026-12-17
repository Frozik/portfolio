import type { LevelId } from '../level/level-definition';
import type { FrontWeaponKind } from './front-weapons';
import type { SpecialKind } from './loadout';

export const MODULES = ['hull', 'engine', 'magnet', 'barrier'] as const;
export type ModuleKind = (typeof MODULES)[number];

export const MEDALS = ['kills-all', 'no-damage', 'rescue-all'] as const;
export type MedalId = (typeof MEDALS)[number];

interface SpecialLevels {
  /** 0 — not bought yet. */
  readonly power: number;
  /** Bought charges not spent yet; a sortie spends the level's own first. */
  readonly charges: number;
}

interface LevelRecord {
  readonly cleared: boolean;
  /** Cleared only with cheat codes so far. */
  readonly cheated?: boolean;
  readonly medals: readonly MedalId[];
}

/** Everything the pilot keeps between sessions. */
export interface SaveData {
  readonly credits: number;
  /** Bought level of each front weapon; absent — not bought. */
  readonly weapons: Readonly<Partial<Record<FrontWeaponKind, number>>>;
  readonly equipped: FrontWeaponKind;
  readonly modules: Readonly<Record<ModuleKind, number>>;
  readonly specials: Readonly<Record<SpecialKind, SpecialLevels>>;
  readonly unlocked: readonly LevelId[];
  readonly records: Readonly<Partial<Record<LevelId, LevelRecord>>>;
}

export const NEW_PILOT: SaveData = {
  credits: 0,
  weapons: { impulse: 1 },
  equipped: 'impulse',
  modules: { hull: 0, engine: 0, magnet: 0, barrier: 0 },
  specials: {
    shield: { power: 1, charges: 1 },
    missiles: { power: 0, charges: 0 },
    ring: { power: 0, charges: 0 },
  },
  unlocked: ['S1-L1'],
  records: {},
};
