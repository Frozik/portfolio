import assert from 'node:assert/strict';
import { describe } from 'node:test';

import { waitFor } from '@frozik/tooling/src/android-e2e/device.ts';
import { defineE2eTest } from '@frozik/tooling/src/android-e2e/e2e-test.ts';

import {
  CALL_TIMEOUT_MS,
  dialerCalls,
  dialerDiagnostics,
  dialerHoldsCallWakeLock,
  dialerLedger,
  dialerRingtonesPlaying,
  endTestlineCalls,
  freshNumber,
  holdForName,
  noCalls,
  ringFromTestline,
} from './support/phone.mts';

const CALL_LIMIT_MS = 60_000;
/** Longer than any wait for a name may last, so the test sees the call wait before it rings. */
const HOLD_MS = 3_000;
const NAME_AFTER_MS = 1_500;

const e2eTest = defineE2eTest(async () => {
  await endTestlineCalls();
  await noCalls();
  await holdForName(0);
});

async function phaseIs(phase: string): Promise<boolean> {
  const calls = await dialerCalls();
  return calls.length === 1 && calls[0]?.phase === phase;
}

describe('waiting for the caller name', () => {
  e2eTest(
    'a held stranger waits silent and awake, and rings once the name comes',
    CALL_LIMIT_MS,
    async () => {
      const namesBefore = (await dialerDiagnostics())['name-arrived'] ?? 0;
      await holdForName(HOLD_MS);
      await ringFromTestline(freshNumber(), { name: 'Courier', nameAfterMs: NAME_AFTER_MS });
      await waitFor(
        'the call waiting for the name',
        () => phaseIs('Delayed'),
        Boolean,
        CALL_TIMEOUT_MS
      );
      const playingWhileWaiting = await dialerRingtonesPlaying();
      const awakeWhileWaiting = await dialerHoldsCallWakeLock();
      await waitFor('the call ringing', () => phaseIs('Ringing'), Boolean, CALL_TIMEOUT_MS);
      await waitFor(
        'the ringtone',
        dialerRingtonesPlaying,
        playing => playing === 1,
        CALL_TIMEOUT_MS
      );
      const awakeWhileRinging = await dialerHoldsCallWakeLock();
      await endTestlineCalls('missed');
      await noCalls();
      const names = await waitFor(
        'the name noted in the diagnostics',
        dialerDiagnostics,
        kinds => (kinds['name-arrived'] ?? 0) > namesBefore,
        CALL_TIMEOUT_MS
      );

      assert.deepEqual(
        [playingWhileWaiting, awakeWhileWaiting, awakeWhileRinging, names['name-arrived']],
        [0, true, false, namesBefore + 1]
      );
    }
  );

  e2eTest(
    'a held stranger whose name never comes rings at the deadline',
    CALL_LIMIT_MS,
    async () => {
      await holdForName(HOLD_MS);
      const number = freshNumber();
      await ringFromTestline(number);
      await waitFor(
        'the call waiting for the name',
        () => phaseIs('Delayed'),
        Boolean,
        CALL_TIMEOUT_MS
      );
      await waitFor('the call ringing', () => phaseIs('Ringing'), Boolean, CALL_TIMEOUT_MS);
      const awakeWhileRinging = await dialerHoldsCallWakeLock();
      await endTestlineCalls('missed');
      await noCalls();
      const [row] = await waitFor(
        'the call in the journal',
        dialerLedger,
        rows => rows[0]?.number === number,
        CALL_TIMEOUT_MS
      );

      assert.equal(awakeWhileRinging, false);
      assert.ok(
        (row?.nameWaitMs ?? 0) > 0,
        `the wait for the name is journaled: ${JSON.stringify(row)}`
      );
    }
  );

  e2eTest('a caller whose name is already there is not held', CALL_LIMIT_MS, async () => {
    await holdForName(HOLD_MS);
    await ringFromTestline(freshNumber(), { name: 'Courier' });
    await waitFor('the call ringing', () => phaseIs('Ringing'), Boolean, CALL_TIMEOUT_MS);
    await endTestlineCalls('missed');
    await noCalls();
  });
});
