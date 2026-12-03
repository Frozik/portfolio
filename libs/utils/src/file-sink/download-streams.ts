import { assertNever } from '../assert/assertNever';
import type { IDownloadStreamOpen, TDownloadStreamWorkerMessage } from './download-stream-protocol';
import {
  isDownloadStreamKeepalive,
  isDownloadStreamOpen,
  isDownloadStreamPageMessage,
} from './download-stream-protocol';

const DOWNLOAD_PATH = 'file-sink-download/';
/** How much the worker asks for ahead of the browser's disk writes. */
const READ_AHEAD_BYTES = 1024 * 1024;
const NOT_FOUND = 404;

/**
 * The service-worker half of a streamed download: a page hands over a port,
 * the worker answers one fetch of a one-time URL with a response fed from that
 * port. Framework-free, so any worker wires it next to its own routes.
 */
export class DownloadStreams {
  private readonly responses = new Map<string, Response>();
  private readonly pathPrefix: string;

  constructor(private readonly scope: string) {
    this.pathPrefix = new URL(DOWNLOAD_PATH, scope).pathname;
  }

  /** Takes a page message it understands; the promise is what the message event must wait for. */
  accept(data: unknown): Promise<void> | undefined {
    if (isDownloadStreamKeepalive(data)) {
      return Promise.resolve();
    }
    if (!isDownloadStreamOpen(data)) {
      return undefined;
    }
    const url = new URL(`${DOWNLOAD_PATH}${crypto.randomUUID()}`, this.scope);
    const { stream, finished } = streamFromPort(data.port);
    this.responses.set(url.pathname, attachment(stream, data));
    send(data.port, { type: 'ready', url: url.href });
    return finished;
  }

  matches(url: URL): boolean {
    return url.pathname.startsWith(this.pathPrefix);
  }

  /** Each URL is answered once: a second fetch of it finds nothing. */
  respond(url: URL): Response {
    const response = this.responses.get(url.pathname);
    this.responses.delete(url.pathname);
    return response ?? new Response(null, { status: NOT_FOUND });
  }
}

function streamFromPort(port: MessagePort): {
  readonly stream: ReadableStream<Uint8Array>;
  readonly finished: Promise<void>;
} {
  const { promise: finished, resolve: finish } = Promise.withResolvers<void>();
  let delivered: (() => void) | undefined;
  const settle = (): void => {
    delivered?.();
    delivered = undefined;
  };
  const stream = new ReadableStream<Uint8Array>(
    {
      start(controller) {
        port.onmessage = ({ data }: MessageEvent<unknown>) => {
          if (!isDownloadStreamPageMessage(data)) {
            return;
          }
          switch (data.type) {
            case 'chunk':
              controller.enqueue(data.chunk);
              break;
            case 'close':
              controller.close();
              port.close();
              finish();
              break;
            case 'abort':
              controller.error(new DOMException('The page aborted the download', 'AbortError'));
              port.close();
              finish();
              break;
            default:
              assertNever(data);
          }
          settle();
        };
      },
      pull() {
        const { promise, resolve } = Promise.withResolvers<void>();
        delivered = resolve;
        send(port, { type: 'pull' });
        return promise;
      },
      cancel() {
        send(port, { type: 'cancel' });
        port.close();
        settle();
        finish();
      },
    },
    new ByteLengthQueuingStrategy({ highWaterMark: READ_AHEAD_BYTES })
  );
  return { stream, finished };
}

function attachment(
  stream: ReadableStream<Uint8Array>,
  { name, mime }: Pick<IDownloadStreamOpen, 'name' | 'mime'>
): Response {
  return new Response(stream, {
    headers: {
      'Content-Type': mime === '' ? 'application/octet-stream' : mime,
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeFilename(name)}`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

/** RFC 8187 leaves `'`, `(`, `)` and `*` out of the characters a filename may carry unescaped. */
function encodeFilename(name: string): string {
  return encodeURIComponent(name).replace(
    /['()*]/g,
    character => `%${character.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

function send(port: MessagePort, message: TDownloadStreamWorkerMessage): void {
  port.postMessage(message);
}
