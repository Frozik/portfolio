import { action, computed, makeObservable, observableRef, runInAction } from 'mobx';

import type { IDiagnosticsLog } from '../../diagnostics/domain/ports/diagnostics-log';
import type { IClock } from '../../policy/domain/ports/clock';
import { codesInScope } from '../domain/numbering/numbering-blocks';
import type { INumberingDownloads, INumberingDraft } from '../domain/ports/numbering-downloads';
import type { INumberingSource, TNumberingSourceFailure } from '../domain/ports/numbering-source';

/** A site is read one page at a time, this long apart, so that it never takes the app for an attack. */
export const PAGE_INTERVAL_MS = 2_000;

export interface INumberingUpdatePorts {
  readonly numberingDownloads: INumberingDownloads;
  readonly clock: IClock;
  readonly wait: (milliseconds: number) => Promise<void>;
  readonly diagnostics: IDiagnosticsLog;
}

/** How far a download has come: the codes read of those the source listed (none before it has). */
interface INumberingProgress {
  readonly done: number;
  readonly total: number;
}

export type TNumberingUpdateState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'running'; readonly progress: INumberingProgress }
  | { readonly kind: 'paused'; readonly progress: INumberingProgress }
  | {
      readonly kind: 'failed';
      readonly progress: INumberingProgress;
      readonly failure: TNumberingSourceFailure;
    };

const NO_PROGRESS: INumberingProgress = { done: 0, total: 0 };

/**
 * Downloads one source's pages into a draft the database keeps, so a pause — or the app closing —
 * loses nothing; the catalogue takes the source's part only once every page is in.
 */
export class NumberingUpdate {
  private draft: INumberingDraft | null = null;
  private wanted = false;
  private failure: TNumberingSourceFailure | null = null;
  private running: Promise<void> | null = null;
  private lastRequest: number | null = null;

  constructor(
    private readonly ports: INumberingUpdatePorts,
    readonly source: INumberingSource,
    /** Called once the source's part has landed in the catalogue. */
    private readonly landed: () => Promise<void>
  ) {
    makeObservable<NumberingUpdate, 'draft' | 'wanted' | 'failure'>(this, {
      draft: observableRef,
      wanted: observableRef,
      failure: observableRef,
      state: computed,
      pause: action,
    });
  }

  get state(): TNumberingUpdateState {
    const progress =
      this.draft === null ? NO_PROGRESS : { done: this.draft.done, total: this.draft.codes.length };
    if (this.wanted) {
      return { kind: 'running', progress };
    }
    if (this.failure !== null) {
      return { kind: 'failed', progress, failure: this.failure };
    }
    return this.draft === null ? { kind: 'idle' } : { kind: 'paused', progress };
  }

  async load(): Promise<void> {
    const draft = await this.ports.numberingDownloads.draft(this.source.name);
    runInAction(() => {
      this.draft = draft;
    });
  }

  /** Starts a download, or goes on with the one paused; a resume while a page is on its way joins it. */
  resume(): Promise<void> {
    runInAction(() => {
      this.wanted = true;
      this.failure = null;
    });
    this.running ??= this.run().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  /** Stops after the page on its way, keeping every page read. */
  pause(): void {
    this.wanted = false;
  }

  /** Forgets the paused download; the catalogue keeps what it had. */
  async discard(): Promise<void> {
    this.pause();
    await this.running;
    await this.ports.numberingDownloads.discard(this.source.name);
    runInAction(() => {
      this.draft = null;
      this.failure = null;
    });
  }

  private async run(): Promise<void> {
    while (this.wanted) {
      const draft = this.draft ?? (await this.listed());
      if (draft === null) {
        return;
      }
      const next = draft.codes[draft.done];
      if (next === undefined) {
        await this.finish(draft);
        return;
      }
      await this.pace();
      const block = await this.source.block(next);
      if (!block.ok) {
        this.fail(block.error, next);
        return;
      }
      await this.ports.numberingDownloads.keep(this.source.name, block.value);
      runInAction(() => {
        this.draft = { ...draft, done: draft.done + 1 };
      });
    }
  }

  private async listed(): Promise<INumberingDraft | null> {
    await this.pace();
    const listed = await this.source.codes();
    if (!listed.ok) {
      this.fail(listed.error, 'codes');
      return null;
    }
    const codes = codesInScope(listed.value, this.source.scope);
    if (codes.length < listed.value.length) {
      this.ports.diagnostics.log('warn', 'app', 'numbering-codes-out-of-scope', {
        source: this.source.name,
        codes: String(listed.value.length - codes.length),
      });
    }
    await this.ports.numberingDownloads.start(this.source.name, codes);
    const draft = { codes, done: 0 };
    runInAction(() => {
      this.draft = draft;
    });
    return draft;
  }

  private async finish(draft: INumberingDraft): Promise<void> {
    await this.ports.numberingDownloads.finish(this.source.name, this.ports.clock.now());
    runInAction(() => {
      this.draft = null;
      this.wanted = false;
    });
    this.ports.diagnostics.log('info', 'app', 'numbering-updated', {
      source: this.source.name,
      codes: String(draft.codes.length),
    });
    await this.landed();
  }

  private async pace(): Promise<void> {
    const now = this.ports.clock.now().epochMilliseconds;
    if (this.lastRequest !== null) {
      const since = now - this.lastRequest;
      if (since < PAGE_INTERVAL_MS) {
        await this.ports.wait(PAGE_INTERVAL_MS - since);
      }
    }
    this.lastRequest = this.ports.clock.now().epochMilliseconds;
  }

  private fail(failure: TNumberingSourceFailure, page: string): void {
    runInAction(() => {
      this.failure = failure;
      this.wanted = false;
    });
    this.ports.diagnostics.log('warn', 'app', 'numbering-update-failed', {
      source: this.source.name,
      page,
      failure: failure.kind === 'http' ? `http-${failure.status}` : failure.kind,
    });
  }
}
