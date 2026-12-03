import { isNil } from 'lodash-es';

import { assertNever } from '../assert/assertNever';
import type { IDownloadStreamOpen, TDownloadStreamPageMessage } from './download-stream-protocol';
import {
  DOWNLOAD_STREAM_KEEPALIVE,
  DOWNLOAD_STREAM_OPEN,
  isDownloadStreamWorkerMessage,
} from './download-stream-protocol';
import type { FileSinkOpening, FileSinkOptions } from './file-sink';

/** A worker from an older deployment ignores the request; the page stops waiting for it. */
const READY_TIMEOUT_MS = 10_000;
/** Firefox stops a worker that has seen no event for 30 s, even in the middle of a download. */
const KEEPALIVE_INTERVAL_MS = 10_000;
/** A small file is written before the frame's navigation turns into a download; removing it sooner cancels that. */
const FRAME_REMOVAL_DELAY_MS = 60_000;

/**
 * The page's own service worker turns the stream into a download the browser
 * writes to disk as it arrives. The worker must run `DownloadStreams`.
 */
export async function openServiceWorkerDownloadSink({
  name,
  type,
}: FileSinkOptions): Promise<FileSinkOpening> {
  const worker = navigator.serviceWorker.controller;
  if (isNil(worker)) {
    return { kind: 'unavailable' };
  }
  const channel = new MessageChannel();
  const open: IDownloadStreamOpen = {
    type: DOWNLOAD_STREAM_OPEN,
    name,
    mime: type?.mime ?? '',
    port: channel.port2,
  };
  worker.postMessage(open, [channel.port2]);
  const url = await readyUrl(channel.port1);
  if (isNil(url)) {
    channel.port1.close();
    return { kind: 'unavailable' };
  }
  return {
    kind: 'opened',
    strategy: 'service-worker-download',
    writable: writableOverPort(channel.port1, worker, url),
  };
}

function readyUrl(port: MessagePort): Promise<string | undefined> {
  return new Promise(resolve => {
    const timer = setTimeout(() => resolve(undefined), READY_TIMEOUT_MS);
    port.onmessage = ({ data }: MessageEvent<unknown>) => {
      if (isDownloadStreamWorkerMessage(data) && data.type === 'ready') {
        clearTimeout(timer);
        resolve(data.url);
      }
    };
  });
}

/** The worker grants one chunk per `pull`, so the page never runs ahead of the disk. */
function writableOverPort(
  port: MessagePort,
  worker: ServiceWorker,
  url: string
): WritableStream<Uint8Array> {
  let credits = 0;
  let cancelled = false;
  let woken: (() => void) | undefined;
  const keepalive = setInterval(
    // oxlint-disable-next-line unicorn/require-post-message-target-origin -- ServiceWorker.postMessage takes transferables, not an origin
    () => worker.postMessage({ type: DOWNLOAD_STREAM_KEEPALIVE }),
    KEEPALIVE_INTERVAL_MS
  );
  const frame = downloadFrame(url);
  const finish = (): void => {
    clearInterval(keepalive);
    port.close();
    setTimeout(() => frame.remove(), FRAME_REMOVAL_DELAY_MS);
  };
  return new WritableStream<Uint8Array>({
    start(controller) {
      port.onmessage = ({ data }: MessageEvent<unknown>) => {
        if (!isDownloadStreamWorkerMessage(data)) {
          return;
        }
        switch (data.type) {
          case 'ready':
            return;
          case 'pull':
            credits += 1;
            break;
          case 'cancel':
            cancelled = true;
            controller.error(new DOMException('The download was cancelled', 'AbortError'));
            finish();
            break;
          default:
            assertNever(data);
        }
        woken?.();
        woken = undefined;
      };
    },
    async write(chunk) {
      while (credits === 0 && !cancelled) {
        await new Promise<void>(resolve => {
          woken = resolve;
        });
      }
      if (cancelled) {
        return;
      }
      credits -= 1;
      const copy = chunk.slice();
      send(port, { type: 'chunk', chunk: copy }, [copy.buffer]);
    },
    close() {
      send(port, { type: 'close' });
      finish();
    },
    abort() {
      send(port, { type: 'abort' });
      finish();
    },
  });
}

function downloadFrame(url: string): HTMLIFrameElement {
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.src = url;
  document.body.append(frame);
  return frame;
}

function send(
  port: MessagePort,
  message: TDownloadStreamPageMessage,
  transfer: readonly Transferable[] = []
): void {
  port.postMessage(message, [...transfer]);
}
