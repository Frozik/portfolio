import assert from 'node:assert/strict';
import { describe } from 'node:test';

import { adb, waitFor } from '@frozik/tooling/src/android-e2e/device.ts';
import { defineE2eTest } from '@frozik/tooling/src/android-e2e/e2e-test.ts';

import {
  CALL_TIMEOUT_MS,
  dialerCallNotice,
  dialerCalls,
  dialerRingtonesPlaying,
  endTestlineCalls,
  freshNumber,
  noCalls,
  ringFromTestline,
  setDoNotDisturb,
} from './support/phone.mts';

const CALL_LIMIT_MS = 90_000;
/** Telecom applies a new Do Not Disturb mode to calls a few seconds after the system enters it. */
const DND_REACHES_TELECOM_MS = 30_000;

/** Rings throwaway calls until Telecom marks one as held back by Do Not Disturb. */
async function untilTelecomHoldsCallsBack(): Promise<void> {
  await waitFor(
    'Telecom holding calls back',
    async () => {
      await ringFromTestline(freshNumber());
      await waitFor('the probe call', dialerCalls, calls => calls.length === 1, CALL_TIMEOUT_MS);
      const filtered = await adb('shell', 'dumpsys', 'telecom');
      await endTestlineCalls('missed');
      await noCalls();
      return filtered.split('\n').findLast(line => line.includes('FILTERING_COMPLETED')) ?? '';
    },
    line => line.includes('DND suppressed'),
    DND_REACHES_TELECOM_MS
  );
}

const e2eTest = defineE2eTest(async () => {
  await endTestlineCalls();
  await noCalls();
  await setDoNotDisturb('off');
});

describe('the call notification', () => {
  e2eTest(
    'a ringing call is a foreground call notification that takes the screen, gone when the call ends',
    CALL_LIMIT_MS,
    async () => {
      await ringFromTestline(freshNumber());
      const notice = await waitFor(
        'the call notification',
        dialerCallNotice,
        found => found !== null,
        CALL_TIMEOUT_MS
      );
      await endTestlineCalls('missed');
      await noCalls();
      await waitFor(
        'no call notification',
        dialerCallNotice,
        found => found === null,
        CALL_TIMEOUT_MS
      );

      assert.deepEqual(notice, { channel: 'incoming_v1', fullScreen: true, insistent: false });
    }
  );

  e2eTest(
    'a call Do Not Disturb holds back is a quiet notification, without the screen and without a sound',
    CALL_LIMIT_MS,
    async () => {
      await setDoNotDisturb('alarms');
      await untilTelecomHoldsCallsBack();
      await ringFromTestline(freshNumber());
      const notice = await waitFor(
        'the call notification',
        dialerCallNotice,
        found => found !== null,
        CALL_TIMEOUT_MS
      );
      const calls = await dialerCalls();
      const playing = await dialerRingtonesPlaying();
      await endTestlineCalls('missed');
      await noCalls();
      await setDoNotDisturb('off');

      assert.deepEqual(
        [notice, calls.map(call => call.phase), playing],
        [{ channel: 'incoming_quiet_v1', fullScreen: false, insistent: false }, ['Silent'], 0]
      );
    }
  );
});
