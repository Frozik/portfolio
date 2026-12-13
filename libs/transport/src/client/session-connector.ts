import { settleTeardown } from '../frame/settle';
import type { ITransportSession, TransportProtocol } from '../shared/session';

export type TransportMode = 'auto' | TransportProtocol;

/** Why HTTP/3 was not used. The browser exposes no network error, only what is below. */
export type Http3Failure =
  /** The browser has no WebTransport. */
  | { readonly kind: 'unsupported' }
  /** The browser gave up on the handshake, with its own message, this long after the attempt began. */
  | { readonly kind: 'refused'; readonly message: string; readonly afterMs: number }
  /** No session within the connect timeout: nothing came back over UDP. */
  | { readonly kind: 'timeout'; readonly afterMs: number }
  /** A session, but no stream within the connect timeout. */
  | { readonly kind: 'no-stream'; readonly afterMs: number };

export type TransportState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'connecting' }
  | { readonly kind: 'open'; readonly protocol: 'http3' }
  /** `http3Failure` is set when `auto` fell back; a forced WebSocket has none. */
  | { readonly kind: 'open'; readonly protocol: 'websocket'; readonly http3Failure?: Http3Failure }
  /** `http3Failure` is set when `auto` gave up on HTTP/3 before the WebSocket failed too. */
  | { readonly kind: 'failed'; readonly reason: string; readonly http3Failure?: Http3Failure };

export interface SessionOpeners {
  /** Absent where the browser has no WebTransport. */
  readonly http3: (() => Promise<ITransportSession>) | undefined;
  readonly websocket: () => ITransportSession;
}

export interface SessionConnectorOptions {
  readonly openers: SessionOpeners;
  readonly mode: TransportMode;
  readonly connectTimeoutMs: number;
  /** After HTTP/3 fails, reconnects go straight to the fallback for this long. */
  readonly http3RetryAfterMs: number;
  readonly now: () => number;
}

type OpenedSession =
  | { readonly session: ITransportSession; readonly protocol: 'http3' }
  | {
      readonly session: ITransportSession;
      readonly protocol: 'websocket';
      readonly http3Failure?: Http3Failure;
    };

type Http3Attempt =
  | { readonly kind: 'opened'; readonly opened: OpenedSession }
  | { readonly kind: 'not-wanted' }
  | { readonly kind: 'unavailable'; readonly failure: Http3Failure };

type ConnectStage = 'session' | 'stream';

/** The WebSocket failed after HTTP/3 already had: carries both, so neither reason is lost. */
class FallbackFailedError extends Error {
  constructor(
    cause: unknown,
    readonly http3Failure: Http3Failure
  ) {
    super(cause instanceof Error ? cause.message : String(cause), { cause });
  }
}

class ConnectTimeoutError extends Error {
  constructor(
    readonly stage: ConnectStage,
    readonly afterMs: number
  ) {
    super(
      stage === 'session'
        ? `no session within ${afterMs} ms`
        : `HTTP/3 session opened, but no stream within ${afterMs} ms`
    );
  }
}

/** Owns the one live session: opens it lazily, prefers HTTP/3, falls back, reopens after a drop. */
export class SessionConnector {
  private current: Promise<ITransportSession> | undefined;
  private generation = 0;
  private lastHttp3Failure: { readonly at: number; readonly failure: Http3Failure } | undefined;
  private stateValue: TransportState = { kind: 'idle' };
  private mode: TransportMode;
  private readonly listeners = new Set<(state: TransportState) => void>();

  constructor(private readonly options: SessionConnectorOptions) {
    this.mode = options.mode;
  }

  get state(): TransportState {
    return this.stateValue;
  }

  session(): Promise<ITransportSession> {
    if (this.current === undefined) {
      this.generation += 1;
      this.current = this.connect(this.generation);
    }
    return this.current;
  }

  subscribe(listener: (state: TransportState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  setMode(mode: TransportMode): void {
    this.mode = mode;
    this.lastHttp3Failure = undefined;
    this.drop();
  }

  /** Closes the live session; the next call opens a fresh one. */
  reconnect(): void {
    this.drop();
  }

  dispose(): void {
    this.drop();
    this.listeners.clear();
  }

  private drop(): void {
    const current = this.current;
    this.current = undefined;
    this.generation += 1;
    this.setState({ kind: 'idle' });
    if (current !== undefined) {
      settleTeardown(current.then(session => session.close()));
    }
  }

  private async connect(generation: number): Promise<ITransportSession> {
    this.setState({ kind: 'connecting' });
    try {
      const opened = await this.open();
      if (this.generation !== generation) {
        opened.session.close();
        throw new Error('transport mode changed while connecting');
      }
      this.setState(openState(opened));
      const forget = () => this.forget(generation);
      opened.session.closed.then(forget, forget);
      return opened.session;
    } catch (error) {
      if (this.generation === generation) {
        this.current = undefined;
        this.setState(failedState(error));
      }
      throw error;
    }
  }

  private forget(generation: number): void {
    if (this.generation === generation && this.current !== undefined) {
      this.current = undefined;
      this.setState({ kind: 'idle' });
    }
  }

  private async open(): Promise<OpenedSession> {
    const attempt = await this.tryHttp3();
    switch (attempt.kind) {
      case 'opened':
        return attempt.opened;
      case 'not-wanted':
        return this.openWebSocket(undefined);
      case 'unavailable':
        try {
          return await this.openWebSocket(attempt.failure);
        } catch (error) {
          throw new FallbackFailedError(error, attempt.failure);
        }
    }
  }

  private async tryHttp3(): Promise<Http3Attempt> {
    if (this.mode === 'websocket') {
      return { kind: 'not-wanted' };
    }
    const http3 = this.options.openers.http3;
    if (http3 === undefined) {
      if (this.mode === 'http3') {
        throw new Error('HTTP/3 is not available in this browser');
      }
      return { kind: 'unavailable', failure: { kind: 'unsupported' } };
    }
    const recent = this.recentHttp3Failure();
    if (recent !== undefined) {
      return { kind: 'unavailable', failure: recent };
    }
    const startedAt = this.options.now();
    try {
      const session = await this.established(await http3(), 'http3');
      return { kind: 'opened', opened: { session, protocol: 'http3' } };
    } catch (error) {
      if (this.mode === 'http3') {
        throw error;
      }
      const failure = describeHttp3Failure(error, this.options.now() - startedAt);
      this.lastHttp3Failure = { at: this.options.now(), failure };
      return { kind: 'unavailable', failure };
    }
  }

  private async openWebSocket(http3Failure: Http3Failure | undefined): Promise<OpenedSession> {
    const session = await this.established(this.options.openers.websocket(), 'websocket');
    return http3Failure === undefined
      ? { session, protocol: 'websocket' }
      : { session, protocol: 'websocket', http3Failure };
  }

  /** In `auto`, reconnects skip HTTP/3 for a while after it failed and report that failure. */
  private recentHttp3Failure(): Http3Failure | undefined {
    const last = this.lastHttp3Failure;
    if (this.mode !== 'auto' || last === undefined) {
      return undefined;
    }
    return this.options.now() - last.at < this.options.http3RetryAfterMs ? last.failure : undefined;
  }

  /**
   * A session counts once it is ready and, over HTTP/3, has opened a stream —
   * both within the one connect timeout. Safari waits for WebTransport stream
   * credit that a server built on an older draft never grants: its sessions
   * turn ready, yet no stream ever opens.
   */
  private async established(
    session: ITransportSession,
    protocol: TransportProtocol
  ): Promise<ITransportSession> {
    const timeoutMs = this.options.connectTimeoutMs;
    let stage: ConnectStage = 'session';
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new ConnectTimeoutError(stage, timeoutMs)), timeoutMs);
    });
    try {
      await Promise.race([session.ready, timeout]);
      if (protocol === 'http3') {
        stage = 'stream';
        await Promise.race([openProbeStream(session), timeout]);
      }
      return session;
    } catch (error) {
      settleTeardown(session.ready);
      settleTeardown(session.closed);
      session.close();
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  private setState(state: TransportState): void {
    this.stateValue = state;
    for (const listener of this.listeners) {
      listener(state);
    }
  }
}

function openState(opened: OpenedSession): TransportState {
  if (opened.protocol === 'http3') {
    return { kind: 'open', protocol: 'http3' };
  }
  return opened.http3Failure === undefined
    ? { kind: 'open', protocol: 'websocket' }
    : { kind: 'open', protocol: 'websocket', http3Failure: opened.http3Failure };
}

function failedState(error: unknown): TransportState {
  const reason = error instanceof Error ? error.message : String(error);
  return error instanceof FallbackFailedError
    ? { kind: 'failed', reason, http3Failure: error.http3Failure }
    : { kind: 'failed', reason };
}

function describeHttp3Failure(error: unknown, afterMs: number): Http3Failure {
  if (error instanceof ConnectTimeoutError) {
    return error.stage === 'session'
      ? { kind: 'timeout', afterMs: error.afterMs }
      : { kind: 'no-stream', afterMs: error.afterMs };
  }
  return {
    kind: 'refused',
    message: error instanceof Error ? error.message : String(error),
    afterMs: Math.round(afterMs),
  };
}

/** Opens a stream and resets it at once; the server sees a stream end before its first frame. */
async function openProbeStream(session: ITransportSession): Promise<void> {
  const opening = session.createBidirectionalStream();
  settleTeardown(opening);
  const stream = await opening;
  settleTeardown(stream.writable.abort());
  settleTeardown(stream.readable.cancel());
}
