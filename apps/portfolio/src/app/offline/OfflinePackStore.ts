import type { TOfflinePackStatus } from '../../sw/offline-pack-protocol';
import type { IOfflinePackPort } from './offlinePackPort';

export type TOfflinePackSnapshot = {
  /** `null` until the worker answers — also forever, where there is no worker. */
  readonly status: TOfflinePackStatus | null;
  /** Whether the pack downloads by itself (the installed app) or only on request (a browser tab). */
  readonly automatic: boolean;
};

/**
 * Created before the landing renders, so it is a plain external store for `useSyncExternalStore`
 * rather than a MobX one: MobX would join the landing's first download for a menu section.
 */
export class OfflinePackStore {
  private snapshot: TOfflinePackSnapshot;

  private readonly listeners = new Set<() => void>();

  private readonly unsubscribe: () => void;

  constructor(
    private readonly port: IOfflinePackPort,
    automatic: boolean
  ) {
    this.snapshot = { status: null, automatic };
    this.unsubscribe = port.subscribe(status => this.update({ status }));
    port.requestStatus();
  }

  readonly getSnapshot = (): TOfflinePackSnapshot => this.snapshot;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  readonly download = (): void => {
    this.port.requestWarm();
  };

  /** The visitor installed the app from this very tab: from now on the pack keeps itself up to date. */
  readonly markInstalled = (): void => {
    this.update({ automatic: true });
    this.download();
  };

  /** A worker stopped mid-download never sends a final status; asking again shows the truth. */
  readonly refresh = (): void => {
    this.port.requestStatus();
  };

  dispose(): void {
    this.unsubscribe();
    this.listeners.clear();
  }

  private update(change: Partial<TOfflinePackSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...change };
    for (const listener of this.listeners) {
      listener();
    }
  }
}
