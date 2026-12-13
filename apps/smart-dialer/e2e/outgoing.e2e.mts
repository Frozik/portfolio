import { randomInt } from 'node:crypto';
import { describe } from 'node:test';

import { adb, waitFor } from '@frozik/tooling/src/android-e2e/device.ts';
import { defineE2eTest } from '@frozik/tooling/src/android-e2e/e2e-test.ts';

import {
  CALL_TIMEOUT_MS,
  callScreenAlive,
  callScreenInFront,
  dialFromKeypad,
  dialerCalls,
  dialerInFront,
  hangUpAll,
  noCalls,
} from './support/phone.mts';

const CALL_LIMIT_MS = 90_000;
const MOBILE_DIGITS = 100_000_000;

/** The emulator's modem connects a call to a Dutch mobile number, and drops one to the test line's numbers. */
function mobileNumber(): string {
  return `06${String(randomInt(MOBILE_DIGITS)).padStart(8, '0')}`;
}

const e2eTest = defineE2eTest(async () => {
  await hangUpAll();
  await noCalls();
  await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
  await adb('shell', 'wm', 'dismiss-keyguard');
});

describe('the outgoing call', () => {
  e2eTest(
    'a tel link opens the dialer; a number dialled opens the call screen, gone after the hang-up',
    CALL_LIMIT_MS,
    async () => {
      const number = mobileNumber();
      await adb('shell', 'am', 'start', '-a', 'android.intent.action.DIAL', '-d', `tel:${number}`);
      await waitFor('the dialer in front', dialerInFront, Boolean, CALL_TIMEOUT_MS);

      await dialFromKeypad(number);
      await waitFor('the call screen in front', callScreenInFront, Boolean, CALL_TIMEOUT_MS);
      await waitFor(
        'the call dialled',
        dialerCalls,
        calls => calls.some(call => call.phase === 'Dialing' || call.phase === 'Active'),
        CALL_TIMEOUT_MS
      );

      await hangUpAll();
      await noCalls();
      await waitFor('the call screen gone', callScreenAlive, alive => !alive, CALL_TIMEOUT_MS);
    }
  );
});
