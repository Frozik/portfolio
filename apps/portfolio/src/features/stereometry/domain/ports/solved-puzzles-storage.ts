/** Which levels the player has finished — the one thing the picker remembers between visits. */
export interface ISolvedPuzzlesStorage {
  read(): ReadonlySet<string>;
  write(puzzleIds: ReadonlySet<string>): void;
}
