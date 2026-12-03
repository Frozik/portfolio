/** Page → worker: a download is about to stream; the message carries the port it streams over. */
export const DOWNLOAD_STREAM_OPEN = 'file-sink/download-open';
/** Page → worker while a download streams: every message event restarts the worker's idle timer. */
export const DOWNLOAD_STREAM_KEEPALIVE = 'file-sink/download-keepalive';

export interface IDownloadStreamOpen {
  readonly type: typeof DOWNLOAD_STREAM_OPEN;
  readonly name: string;
  readonly mime: string;
  readonly port: MessagePort;
}

/** Worker → page over the port. */
export type TDownloadStreamWorkerMessage =
  | { readonly type: 'ready'; readonly url: string }
  | { readonly type: 'pull' }
  | { readonly type: 'cancel' };

/** Page → worker over the port. */
export type TDownloadStreamPageMessage =
  | { readonly type: 'chunk'; readonly chunk: Uint8Array<ArrayBuffer> }
  | { readonly type: 'close' }
  | { readonly type: 'abort' };

export function isDownloadStreamOpen(data: unknown): data is IDownloadStreamOpen {
  return (
    hasType(data, DOWNLOAD_STREAM_OPEN) &&
    'name' in data &&
    typeof data.name === 'string' &&
    'mime' in data &&
    typeof data.mime === 'string' &&
    'port' in data &&
    data.port instanceof MessagePort
  );
}

export function isDownloadStreamKeepalive(data: unknown): boolean {
  return hasType(data, DOWNLOAD_STREAM_KEEPALIVE);
}

export function isDownloadStreamWorkerMessage(data: unknown): data is TDownloadStreamWorkerMessage {
  return (
    (hasType(data, 'ready') && 'url' in data && typeof data.url === 'string') ||
    hasType(data, 'pull') ||
    hasType(data, 'cancel')
  );
}

export function isDownloadStreamPageMessage(data: unknown): data is TDownloadStreamPageMessage {
  return (
    (hasType(data, 'chunk') && 'chunk' in data && data.chunk instanceof Uint8Array) ||
    hasType(data, 'close') ||
    hasType(data, 'abort')
  );
}

function hasType<TType extends string>(
  data: unknown,
  type: TType
): data is { readonly type: TType } {
  return typeof data === 'object' && data !== null && 'type' in data && data.type === type;
}
