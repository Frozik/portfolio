export type TransportProtocol = 'http3' | 'websocket';

/** `auto` lets the transport choose; the others force one protocol. */
export type TransportMode = 'auto' | TransportProtocol;

/** `binary` is protobuf; `json` keeps every call that moves no bytes readable on the wire, for debugging. */
export type WireFormat = 'binary' | 'json';

/** Why `auto` did not get HTTP/3. Browsers expose no network error, only these. */
export type Http3Failure =
  | { readonly kind: 'unsupported' }
  | { readonly kind: 'refused'; readonly message: string; readonly afterMs: number }
  | { readonly kind: 'timeout'; readonly afterMs: number }
  | { readonly kind: 'no-stream'; readonly afterMs: number };

export type ConnectionState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'connecting' }
  | { readonly kind: 'open'; readonly protocol: 'http3' }
  | { readonly kind: 'open'; readonly protocol: 'websocket'; readonly http3Failure?: Http3Failure }
  | { readonly kind: 'failed'; readonly reason: string; readonly http3Failure?: Http3Failure };
