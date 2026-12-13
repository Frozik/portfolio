import { describe } from 'node:test';

import { adb, waitFor } from '@frozik/tooling/src/android-e2e/device.ts';
import { defineE2eTest } from '@frozik/tooling/src/android-e2e/e2e-test.ts';

import {
  CALL_TIMEOUT_MS,
  answerRingingCall,
  callScreenAlive,
  callScreenInFront,
  dialerCallNotice,
  dialerCalls,
  endTestlineCalls,
  freshNumber,
  hangUpAll,
  noCalls,
  mergeCalls,
  ringFromTestline,
  setDoNotDisturb,
  setRingerMode,
} from './support/phone.mts';

const CALL_LIMIT_MS = 90_000;

/**
 * The screen off: a ringing call's full-screen intent then opens the call screen itself; with it
 * on, a heads-up shows instead. Pressed again until it stays off: a full-screen notification still
 * fading from the test before wakes the screen once, a few milliseconds after it went dark.
 */
async function screenOff(): Promise<void> {
  await waitFor(
    'the screen off',
    async () => {
      await adb('shell', 'input', 'keyevent', 'KEYCODE_SLEEP');
      return adb('shell', 'dumpsys', 'power');
    },
    power => power.includes('mWakefulness=Asleep'),
    CALL_TIMEOUT_MS
  );
}

const e2eTest = defineE2eTest(async () => {
  await hangUpAll();
  await endTestlineCalls();
  await noCalls();
  // A call notice left from an earlier call would fire its full-screen intent again as the screen sleeps.
  await waitFor(
    'no call notification',
    dialerCallNotice,
    notice => notice === null,
    CALL_TIMEOUT_MS
  );
  await setDoNotDisturb('off');
  await setRingerMode('NORMAL');
  await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
  await adb('shell', 'wm', 'dismiss-keyguard');
});

describe('the call screen', () => {
  e2eTest(
    'a call ringing on a dark screen opens the call screen over the lock, which stays through the talk and leaves after the hang-up',
    CALL_LIMIT_MS,
    async () => {
      await screenOff();
      await ringFromTestline(freshNumber());
      await waitFor('the call screen in front', callScreenInFront, Boolean, CALL_TIMEOUT_MS);

      await answerRingingCall();
      await waitFor(
        'the call talked on',
        dialerCalls,
        calls => calls[0]?.phase === 'Active',
        CALL_TIMEOUT_MS
      );
      await waitFor('the call screen still in front', callScreenInFront, Boolean, CALL_TIMEOUT_MS);

      await endTestlineCalls('remote');
      await noCalls();
      await waitFor('the call screen gone', callScreenAlive, alive => !alive, CALL_TIMEOUT_MS);
    }
  );

  e2eTest(
    'a second call answered holds the first; merged, the two become one conference',
    CALL_LIMIT_MS,
    async () => {
      await ringFromTestline(freshNumber());
      await waitFor(
        'the first call ringing',
        dialerCalls,
        calls => calls[0]?.phase === 'Ringing',
        CALL_TIMEOUT_MS
      );
      await answerRingingCall();
      await waitFor(
        'the first call talked on',
        dialerCalls,
        calls => calls[0]?.phase === 'Active',
        CALL_TIMEOUT_MS
      );

      await ringFromTestline(freshNumber());
      await waitFor(
        'the second call ringing',
        dialerCalls,
        calls => calls.some(call => call.phase === 'Ringing'),
        CALL_TIMEOUT_MS
      );
      await answerRingingCall();
      await waitFor(
        'the first held, the second talked on',
        dialerCalls,
        calls =>
          calls.filter(call => call.phase === 'Held').length === 1 &&
          calls.filter(call => call.phase === 'Active').length === 1,
        CALL_TIMEOUT_MS
      );

      await mergeCalls();
      await waitFor(
        'one conference with both on it',
        dialerCalls,
        calls =>
          calls.some(call => call.conference === 'HOST' && call.phase === 'Active') &&
          calls.filter(call => call.conference === 'MEMBER').length === 2,
        CALL_TIMEOUT_MS
      );
    }
  );
});
