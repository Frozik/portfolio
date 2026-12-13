import { makeAutoObservable, observableRef } from 'mobx';

import type { ISolvedPuzzlesStorage } from '../domain/ports/solved-puzzles-storage';
import type { CameraInteractionMode } from '../domain/types';
import { createSolvedPuzzlesStorage } from '../infrastructure/solved-puzzles-storage';
import type { StereometryControls } from './render/draw';

/**
 * Toolbar state of the stereometry route, plus which puzzles the player has solved. The interaction mode is owned here
 * and read by the camera through a getter; undo/redo availability is owned by
 * the scene state controller and only read through the attached session.
 * Frame-level scene state stays out of MobX on purpose: it changes per frame.
 */
export class StereometryStore {
  fps = 0;
  interactionMode: CameraInteractionMode = 'rotate';
  session: StereometryControls | undefined = undefined;
  solvedPuzzleIds: ReadonlySet<string>;

  constructor(
    private readonly solvedPuzzlesStorage: ISolvedPuzzlesStorage = createSolvedPuzzlesStorage()
  ) {
    this.solvedPuzzleIds = solvedPuzzlesStorage.read();
    makeAutoObservable<StereometryStore, 'solvedPuzzlesStorage'>(
      this,
      { session: observableRef, solvedPuzzleIds: observableRef, solvedPuzzlesStorage: false },
      { autoBind: true }
    );
  }

  isSolved(puzzleId: string): boolean {
    return this.solvedPuzzleIds.has(puzzleId);
  }

  markSolved(puzzleId: string): void {
    if (this.isSolved(puzzleId)) {
      return;
    }

    this.solvedPuzzleIds = new Set([...this.solvedPuzzleIds, puzzleId]);
    this.solvedPuzzlesStorage.write(this.solvedPuzzleIds);
  }

  get canUndo(): boolean {
    return this.session?.history.canUndo ?? false;
  }

  get canRedo(): boolean {
    return this.session?.history.canRedo ?? false;
  }

  attach(session: StereometryControls): void {
    this.session = session;
    this.fps = 0;
  }

  /** Drops the session so toolbar actions can't reach a destroyed renderer. */
  detach(): void {
    this.session = undefined;
  }

  setFps(fps: number): void {
    this.fps = fps;
  }

  setInteractionMode(mode: CameraInteractionMode): void {
    this.interactionMode = mode;
  }

  undo(): void {
    this.session?.undo();
  }

  redo(): void {
    this.session?.redo();
  }

  dispose(): void {
    this.detach();
  }
}
