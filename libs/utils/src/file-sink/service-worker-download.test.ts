import { isNil } from 'lodash-es';

import { assert } from '../assert/assert';
import { DownloadStreams } from './download-streams';
import type { FileSinkOptions } from './file-sink';
import { openFileSink } from './open-file-sink';

const SCOPE = 'https://example.test/app/';
const MEBIBYTE = 1024 * 1024;
const READY_TIMEOUT_MS = 10_000;

const OPTIONS: FileSinkOptions = {
  name: 'report (1).zip',
  type: { description: 'Zip archive', mime: 'application/zip', extension: '.zip' },
  serviceWorkerDownloads: true,
  allowBuffered: false,
};

function controlledBy(postMessage: (data: unknown) => void): void {
  // happy-dom's MessagePort is not the class of the ports its MessageChannel (Node's) hands out.
  vi.stubGlobal('MessagePort', new MessageChannel().port1.constructor);
  vi.stubGlobal('showSaveFilePicker', undefined);
  vi.stubGlobal('navigator', {
    ...navigator,
    vendor: 'Google Inc.',
    serviceWorker: { controller: { postMessage } },
  });
}

/** happy-dom would load the frame over the network; the test reads its URL instead. */
function startedDownloads(): () => URL {
  const append = vi.spyOn(document.body, 'append').mockImplementation(() => undefined);
  return () => {
    const frame = append.mock.lastCall?.[0];
    assert(frame instanceof HTMLIFrameElement, 'the download is started in a frame');
    return new URL(frame.src);
  };
}

function workerWithDownloads(): DownloadStreams {
  const streams = new DownloadStreams(SCOPE);
  controlledBy(data => void streams.accept(data));
  return streams;
}

async function openDownload(streams: DownloadStreams): Promise<{
  readonly writer: WritableStreamDefaultWriter<Uint8Array>;
  readonly url: URL;
  readonly response: Response;
}> {
  const downloadUrl = startedDownloads();
  const opening = await openFileSink(OPTIONS);
  assert(opening.kind === 'opened', 'the worker accepts the download');
  expect(opening.strategy).toBe('service-worker-download');
  const url = downloadUrl();
  return { writer: opening.writable.getWriter(), url, response: streams.respond(url) };
}

function flushMessages(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve));
}

describe('download streamed by the service worker', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('hands the written bytes to the browser as a named attachment', async () => {
    const streams = workerWithDownloads();
    const { writer, response } = await openDownload(streams);

    await writer.write(new Uint8Array([1, 2, 3]));
    await writer.write(new Uint8Array([4, 5]));
    await writer.close();

    expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3, 4, 5]));
    expect(response.headers.get('Content-Disposition')).toBe(
      "attachment; filename*=UTF-8''report%20%281%29.zip"
    );
    expect(response.headers.get('Content-Type')).toBe('application/zip');
  });

  it('answers the download URL once and nothing else under its path', async () => {
    const streams = workerWithDownloads();
    const { writer, url } = await openDownload(streams);
    await writer.close();

    expect(streams.matches(url)).toBe(true);
    expect(streams.matches(new URL(`${SCOPE}index.html`))).toBe(false);
    expect(streams.respond(url).status).toBe(404);
  });

  it('keeps the page from writing further ahead than the worker reads', async () => {
    const streams = workerWithDownloads();
    const { writer, response } = await openDownload(streams);
    const settled: number[] = [];

    const writes = [0, 1, 2, 3].map(index =>
      writer.write(new Uint8Array(MEBIBYTE)).then(() => settled.push(index))
    );
    await flushMessages();
    await flushMessages();

    expect(settled.length).toBeLessThan(writes.length);
    const body = response.arrayBuffer();
    await Promise.all(writes);
    await writer.close();
    expect((await body).byteLength).toBe(writes.length * MEBIBYTE);
  });

  it('fails the page’s stream when the user cancels the download', async () => {
    const streams = workerWithDownloads();
    const { writer, response } = await openDownload(streams);
    assert(!isNil(response.body), 'the attachment has a body');

    await response.body.cancel();

    await expect(writer.closed).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('gives up on a worker that never answers, and buffers only when allowed', async () => {
    vi.useFakeTimers();
    controlledBy(() => undefined);

    const streamed = openFileSink(OPTIONS);
    const buffered = openFileSink({ ...OPTIONS, allowBuffered: true });
    await vi.advanceTimersByTimeAsync(READY_TIMEOUT_MS);

    expect(await streamed).toEqual({ kind: 'unavailable' });
    expect(await buffered).toMatchObject({ kind: 'opened', strategy: 'blob-download' });
  });
});
