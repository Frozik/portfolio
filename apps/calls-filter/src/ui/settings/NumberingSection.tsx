import { assertNever } from '@frozik/utils/assert/assertNever';
import { observer } from 'mobx-react-lite';
import type { Temporal } from 'temporal-polyfill';

import type {
  NumberingUpdate,
  TNumberingUpdateState,
} from '../../contexts/phone/application/NumberingUpdate';
import type { TNumberingSourceFailure } from '../../contexts/phone/domain/ports/numbering-source';
import type { ITexts } from '../../texts/texts';
import { useTexts } from '../../texts/use-texts';
import { useApp } from '../AppContext';
import { momentText } from '../format';
import { Button } from '../kit/Button';
import { Hint } from '../kit/Hint';
import { ProgressBar } from '../kit/ProgressBar';
import { Row } from '../kit/Row';
import { Section } from '../kit/Section';

function failureText(texts: ITexts, failure: TNumberingSourceFailure, source: string): string {
  switch (failure.kind) {
    case 'offline':
      return texts.numberingUpdate.failure.offline;
    case 'http':
      return texts.numberingUpdate.failure.http(failure.status);
    case 'unreadable':
      return texts.numberingUpdate.failure.unreadable(source);
    default:
      return assertNever(failure);
  }
}

function progressText(texts: ITexts, state: TNumberingUpdateState): string | null {
  switch (state.kind) {
    case 'idle':
      return null;
    case 'running':
      return state.progress.total === 0
        ? texts.numberingUpdate.listing
        : texts.numberingUpdate.running(state.progress.done, state.progress.total);
    case 'paused':
    case 'failed':
      return state.progress.total === 0
        ? null
        : texts.numberingUpdate.paused(state.progress.done, state.progress.total);
    default:
      return assertNever(state);
  }
}

/** One site's part of the catalogue: when it was updated, and its download with pause and resume. */
const NumberingSource = observer(function NumberingSource({
  update,
}: {
  readonly update: NumberingUpdate;
}) {
  const app = useApp();
  const texts = useTexts();
  const { clock } = app;
  const { state, source } = update;
  const at = app.numberingCatalogue.sources.find(known => known.source === source.name)?.at;
  const moment = (instant: Temporal.Instant) =>
    momentText(
      texts,
      instant.toZonedDateTimeISO(clock.timeZone()).toPlainDateTime(),
      clock.localNow().toPlainDate()
    );
  const testID = `numbering-${source.name}`;
  const hasProgress = state.kind !== 'idle' && state.progress.total > 0;
  return (
    <>
      <Row
        testID={`${testID}-${state.kind}`}
        title={texts.numberingUpdate.scope(source.name, source.scope)}
        subtitle={
          progressText(texts, state) ??
          (at === undefined
            ? texts.numberingUpdate.never
            : texts.numberingUpdate.updated(moment(at)))
        }
      />
      {hasProgress ? (
        <ProgressBar
          testID={`${testID}-progress`}
          done={state.progress.done}
          total={state.progress.total}
        />
      ) : null}
      {state.kind === 'failed' ? (
        <Hint
          testID={`${testID}-failure`}
          tone="danger"
          text={failureText(texts, state.failure, source.name)}
        />
      ) : null}
      {state.kind === 'running' ? (
        <Button
          testID={`${testID}-pause`}
          variant="secondary"
          label={texts.numberingUpdate.pause}
          onPress={() => update.pause()}
        />
      ) : (
        <Button
          testID={`${testID}-resume`}
          variant="secondary"
          label={
            state.kind === 'idle' ? texts.numberingUpdate.update : texts.numberingUpdate.resume
          }
          onPress={() => void update.resume()}
        />
      )}
      {hasProgress && state.kind !== 'running' ? (
        <Button
          testID={`${testID}-discard`}
          variant="quiet"
          label={texts.numberingUpdate.discard}
          onPress={() => void update.discard()}
        />
      ) : null}
    </>
  );
});

/** The numbering catalogue: what it is for, and each site that answers for a part of it. */
export const NumberingSection = observer(function NumberingSection() {
  const app = useApp();
  const texts = useTexts();
  return (
    <Section title={texts.numberingUpdate.title}>
      <Hint text={texts.numberingUpdate.what} />
      {app.numberingUpdates.map(update => (
        <NumberingSource key={update.source.name} update={update} />
      ))}
    </Section>
  );
});
