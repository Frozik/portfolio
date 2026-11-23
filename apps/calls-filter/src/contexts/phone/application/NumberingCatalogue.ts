import { uniq } from 'lodash-es';
import { makeObservable, observable, observableRef, reaction, runInAction } from 'mobx';

import type { IDiagnosticsLog } from '../../diagnostics/domain/ports/diagnostics-log';
import type { TE164Digits } from '../domain/caller';
import type { INumberingDetails } from '../domain/numbering/numbering-details';
import { numberingDetailsOf } from '../domain/numbering/numbering-details';
import { numberingPathOf } from '../domain/numbering/numbering-lookup';
import type { INumberingLookup, INumberingSourceState } from '../domain/ports/numbering-catalogue';

export interface INumberingCataloguePorts {
  readonly numberingLookup: INumberingLookup;
  readonly diagnostics: IDiagnosticsLog;
}

/**
 * Where numbers are from and whose network: the catalogue lives in the app's database, and the
 * numbers the screens show are looked up there in batches, then known until it changes.
 */
export class NumberingCatalogue {
  sources: readonly INumberingSourceState[] = [];
  private readonly known = observable.map<TE164Digits, INumberingDetails | null>([], {
    deep: false,
  });
  private ready: Promise<boolean> | null = null;

  constructor(private readonly ports: INumberingCataloguePorts) {
    makeObservable(this, { sources: observableRef });
  }

  /** Fills the catalogue from the shipped table when that is newer; the screens wait for nothing. */
  open(): Promise<boolean> {
    this.ready ??= this.prepare();
    return this.ready;
  }

  /** What is known of a number; `null` until it is looked up, or when the catalogue knows nothing. */
  detailsOf(digits: TE164Digits): INumberingDetails | null {
    return this.known.get(digits) ?? null;
  }

  /** Looks up the numbers the screens show as they change; returns the stop. */
  follow(numbers: () => readonly (TE164Digits | null)[]): () => void {
    return reaction(
      () => numbers().filter((digits): digits is TE164Digits => digits !== null),
      shown => void this.learn(shown),
      { fireImmediately: true }
    );
  }

  /** Looks the numbers up that are not known yet, all in one query. */
  async learn(numbers: readonly TE164Digits[]): Promise<void> {
    if (!(await this.open())) {
      return;
    }
    const unknown = uniq(numbers).filter(digits => !this.known.has(digits));
    if (unknown.length === 0) {
      return;
    }
    await this.lookUp(unknown);
  }

  /** After a source's download landed: what is known is looked up again. */
  async reload(): Promise<void> {
    await this.loadSources();
    await this.lookUp([...this.known.keys()]);
  }

  private async lookUp(numbers: readonly TE164Digits[]): Promise<void> {
    const entries = await this.ports.numberingLookup.entriesFor(numbers);
    runInAction(() => {
      for (const digits of numbers) {
        this.known.set(digits, numberingDetailsOf(numberingPathOf(entries, digits)));
      }
    });
  }

  private async prepare(): Promise<boolean> {
    try {
      await this.ports.numberingLookup.prepare();
      await this.loadSources();
      return true;
    } catch (error: unknown) {
      this.ports.diagnostics.log('error', 'app', 'numbering-catalogue-failed', {
        error: String(error),
      });
      return false;
    }
  }

  private async loadSources(): Promise<void> {
    const sources = await this.ports.numberingLookup.sources();
    runInAction(() => {
      this.sources = sources;
    });
  }
}
