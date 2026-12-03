export type FileSinkStrategy = 'file-system-access' | 'service-worker-download' | 'blob-download';

export interface FileSinkType {
  readonly description: string;
  readonly mime: string;
  readonly extension: string;
}

export interface FileSinkOptions {
  readonly name: string;
  /** Offered to the save dialog as the file's type; absent, the dialog applies no filter. */
  readonly type?: FileSinkType;
  /** The page's service worker answers download streams (runs `DownloadStreams`); without it that tier is skipped. */
  readonly serviceWorkerDownloads: boolean;
  /**
   * The last tier keeps the whole file in memory until it is complete. Callers
   * that promise not to buffer (a stream of unknown size) turn it off.
   */
  readonly allowBuffered: boolean;
}

export type FileSinkOpening =
  | {
      readonly kind: 'opened';
      readonly strategy: FileSinkStrategy;
      readonly writable: WritableStream<Uint8Array>;
    }
  | { readonly kind: 'cancelled' }
  | { readonly kind: 'unavailable' };
