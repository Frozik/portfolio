import { cn } from '@frozik/components/components/cn';
import { assertNever } from '@frozik/utils/assert/assertNever';
import { observer } from 'mobx-react-lite';

import { RadioGroup } from '@frozik/components/ui/RadioGroup';
import type { ConnectionModel } from '../../application/ConnectionModel';
import type {
  ConnectionState,
  Http3Failure,
  TransportMode,
  WireFormat,
} from '../../domain/connection';
import { Panel } from '../common/Panel';
import { transportT } from '../translations';

const MODES: readonly TransportMode[] = ['auto', 'http3', 'websocket'];
const WIRE_FORMATS: readonly WireFormat[] = ['binary', 'json'];

function describe(state: ConnectionState): string {
  const texts = transportT.connection.states;
  switch (state.kind) {
    case 'idle':
      return texts.idle;
    case 'connecting':
      return texts.connecting;
    case 'open':
      return texts.open(transportT.connection.protocols[state.protocol]);
    case 'failed':
      return texts.failed(state.reason);
    default:
      return assertNever(state);
  }
}

function describeHttp3Failure(failure: Http3Failure): string {
  const texts = transportT.connection.http3Failure;
  switch (failure.kind) {
    case 'unsupported':
      return texts.unsupported;
    case 'refused':
      return texts.refused(failure.message, failure.afterMs);
    case 'timeout':
      return texts.timeout(failure.afterMs);
    case 'no-stream':
      return texts.noStream(failure.afterMs);
    default:
      return assertNever(failure);
  }
}

/** Failures something between the browser and the server can cause; the others are the browser's or the server's own. */
const NETWORK_FAILURES: ReadonlySet<Http3Failure['kind']> = new Set(['refused', 'timeout']);

const DOT_BY_STATE: Readonly<Record<ConnectionState['kind'], string>> = {
  idle: 'bg-landing-fg-faint',
  connecting: 'bg-warning animate-pulse',
  open: 'bg-success',
  failed: 'bg-error',
};

export const ConnectionPanel = observer(
  ({ connection }: { readonly connection: ConnectionModel }) => (
    <Panel title={transportT.connection.title}>
      <div className="flex items-center gap-3">
        <span
          className={cn('size-2.5 shrink-0 rounded-full', DOT_BY_STATE[connection.state.kind])}
        />
        <span className="text-sm text-landing-fg">{describe(connection.state)}</span>
      </div>
      {connection.http3Failure !== undefined && (
        <div
          className="flex flex-col gap-1.5 text-xs text-warning"
          data-testid="http3-failure"
          data-state={connection.http3Failure.kind}
        >
          <p>{describeHttp3Failure(connection.http3Failure)}</p>
          {NETWORK_FAILURES.has(connection.http3Failure.kind) && (
            <>
              <p className="text-landing-fg-dim">
                {transportT.connection.http3Failure.culpritsHeading}
              </p>
              <ul className="list-disc space-y-0.5 pl-4 text-landing-fg-dim">
                {transportT.connection.http3Failure.culprits.map(culprit => (
                  <li key={culprit}>{culprit}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
      <RadioGroup
        optionType="button"
        options={MODES.map(mode => ({ value: mode, label: transportT.connection.modes[mode] }))}
        value={connection.mode}
        onChange={connection.setMode}
      />
      <p className="text-xs text-landing-fg-dim">{transportT.connection.modeHint}</p>
      <RadioGroup
        optionType="button"
        options={WIRE_FORMATS.map(format => ({
          value: format,
          label: transportT.connection.wireFormats[format],
        }))}
        value={connection.wireFormat}
        onChange={connection.setWireFormat}
      />
      <p className="text-xs text-landing-fg-dim">{transportT.connection.wireFormatHint}</p>
    </Panel>
  )
);
