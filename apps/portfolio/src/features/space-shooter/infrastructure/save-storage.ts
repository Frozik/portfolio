import { createValueStorage } from '@frozik/utils/storage/valueStorage';
import { z } from 'zod';

import { FRONT_WEAPONS } from '../domain/hangar/front-weapons';
import { MEDALS, type MedalId, NEW_PILOT, type SaveData } from '../domain/hangar/save-data';
import type { LevelId } from '../domain/level/level-definition';
import type { ISaveStorage } from '../domain/ports/save-storage';

const STORAGE_KEY = 'space-shooter:save';

/** Medals the game no longer awards are dropped from older saves rather than spoiling them. */
const isMedal = (medal: string): boolean => (MEDALS as readonly string[]).includes(medal);

const SECTORS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'] as const;
const levelId = z.templateLiteral(['S', z.enum(SECTORS), '-', z.string()]);

/** Levels that moved: sector I's boss level was its sixth and is now its fourth. */
const RENAMED: Readonly<Partial<Record<string, LevelId>>> = { 'S1-L6': 'S1-L4' };
const renamed = (id: LevelId): LevelId => RENAMED[id] ?? id;
const level = z.number().int().min(0);
/** Charges used to be a capacity refilled every sortie; an owned special keeps that many. */
const special = z.union([
  z.object({ power: level, charges: level }),
  z
    .object({ power: level, capacity: level })
    .transform(({ power, capacity }) => ({ power, charges: power > 0 ? capacity : 0 })),
]);

const saveSchema = z.object({
  credits: z.number().min(0),
  weapons: z.partialRecord(z.enum(FRONT_WEAPONS), level),
  equipped: z.enum(FRONT_WEAPONS),
  modules: z.object({
    hull: level,
    engine: level,
    magnet: level,
    barrier: level,
  }),
  specials: z
    .object({
      shield: special,
      missiles: special.optional(),
      ring: special.optional(),
      bomb: special.optional(),
      laser: special.optional(),
    })
    .transform(({ shield, missiles, ring, bomb, laser }) => ({
      shield,
      missiles: missiles ?? bomb ?? NEW_PILOT.specials.missiles,
      ring: ring ?? laser ?? NEW_PILOT.specials.ring,
    })),
  unlocked: z.array(levelId),
  records: z.partialRecord(
    levelId,
    z.object({
      cleared: z.boolean(),
      cheated: z.boolean().optional(),
      medals: z
        .array(z.string())
        .transform(medals => medals.filter((medal): medal is MedalId => isMedal(medal))),
    })
  ),
});

/** The pilot's progress in local storage; an entry of another shape falls back to a new pilot. */
export function createSaveStorage(): ISaveStorage {
  return createValueStorage<SaveData>(STORAGE_KEY, {
    fallback: NEW_PILOT,
    parse: raw => {
      const parsed = saveSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) {
        return undefined;
      }
      const { unlocked, records } = parsed.data;
      return {
        ...parsed.data,
        unlocked: (unlocked as LevelId[]).map(renamed),
        records: Object.fromEntries(
          Object.entries(records).map(([id, record]) => [renamed(id as LevelId), record])
        ),
      };
    },
    serialize: save => JSON.stringify(save),
  });
}
