import { z } from 'zod';

const ENTRY_KEY = 'stereometryMove';

const gameHistoryEntrySchema = z.object({
  session: z.string(),
  depth: z.number().int().nonnegative(),
});
const historyStateSchema = z.object({ [ENTRY_KEY]: gameHistoryEntrySchema });

/**
 * What a browser-history entry of a level carries: which mount of the level
 * wrote it, and how many moves deep the construction was at that entry.
 */
export type GameHistoryEntry = z.infer<typeof gameHistoryEntrySchema>;

export function gameHistoryState(entry: GameHistoryEntry): z.infer<typeof historyStateSchema> {
  return { [ENTRY_KEY]: entry };
}

export function readGameHistoryEntry(state: unknown): GameHistoryEntry | undefined {
  return historyStateSchema.safeParse(state).data?.[ENTRY_KEY];
}
