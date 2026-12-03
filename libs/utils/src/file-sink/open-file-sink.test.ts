import { fileSinkStrategy, openFileSink } from './open-file-sink';

const OPTIONS = {
  name: 'echo.bin',
  type: { description: 'Binary', mime: 'application/octet-stream', extension: '.bin' },
  serviceWorkerDownloads: true,
  allowBuffered: false,
} as const;

describe('file sink', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('prefers the native save dialog when the browser has one', () => {
    vi.stubGlobal('showSaveFilePicker', vi.fn());
    expect(fileSinkStrategy(OPTIONS)).toBe('file-system-access');
  });

  it('streams through the page’s service worker once it controls the page', () => {
    vi.stubGlobal('showSaveFilePicker', undefined);
    vi.stubGlobal('navigator', { ...navigator, vendor: '', serviceWorker: { controller: {} } });
    expect(fileSinkStrategy(OPTIONS)).toBe('service-worker-download');
    expect(
      fileSinkStrategy({ ...OPTIONS, serviceWorkerDownloads: false, allowBuffered: true })
    ).toBe('blob-download');
  });

  it('does not stream through a worker that does not control the page yet', () => {
    vi.stubGlobal('showSaveFilePicker', undefined);
    vi.stubGlobal('navigator', { ...navigator, vendor: '', serviceWorker: { controller: null } });
    expect(fileSinkStrategy({ ...OPTIONS, allowBuffered: true })).toBe('blob-download');
  });

  it('leaves WebKit to the buffered download', () => {
    vi.stubGlobal('showSaveFilePicker', undefined);
    vi.stubGlobal('navigator', {
      ...navigator,
      vendor: 'Apple Computer, Inc.',
      serviceWorker: { controller: {} },
    });
    expect(fileSinkStrategy({ ...OPTIONS, allowBuffered: true })).toBe('blob-download');
  });

  it('offers the buffered download only to callers that accept buffering', async () => {
    vi.stubGlobal('showSaveFilePicker', undefined);
    vi.stubGlobal('navigator', {});
    expect(fileSinkStrategy({ ...OPTIONS, allowBuffered: true })).toBe('blob-download');
    expect(await openFileSink(OPTIONS)).toEqual({ kind: 'unavailable' });
  });

  it('opens the chosen file before anything is written to it', async () => {
    const writable = new WritableStream<Uint8Array>();
    const picker = vi.fn().mockResolvedValue({ createWritable: () => Promise.resolve(writable) });
    vi.stubGlobal('showSaveFilePicker', picker);

    const opening = await openFileSink(OPTIONS);

    expect(opening).toEqual({ kind: 'opened', strategy: 'file-system-access', writable });
    expect(picker).toHaveBeenCalledWith({
      suggestedName: 'echo.bin',
      types: [{ description: 'Binary', accept: { 'application/octet-stream': ['.bin'] } }],
    });
  });

  it('treats a dismissed dialog as a cancellation, not a failure', async () => {
    vi.stubGlobal(
      'showSaveFilePicker',
      vi.fn().mockRejectedValue(new DOMException('dismissed', 'AbortError'))
    );
    expect(await openFileSink(OPTIONS)).toEqual({ kind: 'cancelled' });
  });
});
