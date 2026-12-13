export const CHEAT_CODES = ['iddqd', 'idkfa'] as const;

export type CheatCode = (typeof CHEAT_CODES)[number];
