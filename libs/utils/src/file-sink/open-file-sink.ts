import { isNil } from 'lodash-es';

import { assertNever } from '../assert/assertNever';
import { openBlobDownloadSink } from './blob-download-sink';
import type { FileSinkOpening, FileSinkOptions, FileSinkStrategy } from './file-sink';
import { openFileSystemAccessSink } from './file-system-access-sink';
import { openServiceWorkerDownloadSink } from './service-worker-download-sink';
import './save-file-picker';

const APPLE_VENDOR = 'Apple';

/** Native save dialog where it exists, a download streamed by the page's service worker where it can, a buffered one otherwise. */
export function fileSinkStrategy(
  options: Pick<FileSinkOptions, 'serviceWorkerDownloads' | 'allowBuffered'>
): FileSinkStrategy | undefined {
  if (typeof window !== 'undefined' && !isNil(window.showSaveFilePicker)) {
    return 'file-system-access';
  }
  if (options.serviceWorkerDownloads && canStreamThroughServiceWorker()) {
    return 'service-worker-download';
  }
  return options.allowBuffered ? 'blob-download' : undefined;
}

/**
 * Opens the destination file now and hands back a writable to fill later.
 * Call it from the user's click: the save dialog needs that gesture, and it
 * is gone once anything else has been awaited.
 */
export async function openFileSink(options: FileSinkOptions): Promise<FileSinkOpening> {
  const strategy = fileSinkStrategy(options);
  if (strategy === undefined) {
    return { kind: 'unavailable' };
  }
  switch (strategy) {
    case 'file-system-access':
      return openFileSystemAccessSink(options);
    case 'service-worker-download': {
      const opening = await openServiceWorkerDownloadSink(options);
      return opening.kind === 'unavailable' && options.allowBuffered
        ? openBlobDownloadSink(options)
        : opening;
    }
    case 'blob-download':
      return openBlobDownloadSink(options);
    default:
      return assertNever(strategy);
  }
}

/**
 * The page must already be controlled: on a first visit the worker is not
 * yet in charge. WebKit is left out: StreamSaver, which streamed the same way,
 * gave up and buffered there, so streaming is unproven on it — and every
 * browser on iOS is WebKit.
 */
function canStreamThroughServiceWorker(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    !isNil(navigator.serviceWorker.controller) &&
    !navigator.vendor.startsWith(APPLE_VENDOR)
  );
}
