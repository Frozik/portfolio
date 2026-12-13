import type { PickupId } from './pickups';

/** Weights of the bonus drop on top of the enemy's credits; `nothing` keeps most kills plain. */
export type DropTable = Readonly<Partial<Record<PickupId | 'nothing', number>>>;

const DROP_TABLES_BY_ID = {
  common: {
    nothing: 85,
    boost: 6,
    'barrier-cell': 5,
    magnet: 1,
    'tech-fragment': 1,
  },
  elite: {
    nothing: 60,
    boost: 8,
    'barrier-cell': 15,
    'tech-fragment': 3,
  },
  none: { nothing: 1 },
} as const satisfies Record<string, DropTable>;

export type DropTableId = keyof typeof DROP_TABLES_BY_ID;

export const DROP_TABLES: Readonly<Record<DropTableId, DropTable>> = DROP_TABLES_BY_ID;
