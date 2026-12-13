import assert from 'node:assert/strict';
import { after, describe } from 'node:test';

import { adb, waitFor } from '@frozik/tooling/src/android-e2e/device.ts';
import { defineE2eTest } from '@frozik/tooling/src/android-e2e/e2e-test.ts';

import {
  CALL_TIMEOUT_MS,
  dialerCalls,
  dialerInFront,
  dialerLedger,
  emergencyMark,
  endEveryCall,
  endTestlineCalls,
  freshNumber,
  holdForName,
  noCalls,
  ringFromTestline,
  systemDialerDrawsCall,
  systemDialerInFront,
  taggedOnScreen,
  tapTagged,
} from './support/phone.mts';

const CALL_LIMIT_MS = 120_000;
/** Longer than any wait for a name may last: an ordinary stranger would be seen waiting. */
const HOLD_MS = 3_000;
/**
 * An emergency number only in the emulator's test mode: Telecom treats it as one, the modem dials
 * it as an ordinary number. A real emergency number is never called.
 */
const TEST_EMERGENCY = '0612000000';

const e2eTest = defineE2eTest(async () => {
  await endEveryCall();
  await noCalls();
  await holdForName(0);
  await adb('shell', 'cmd', 'phone', 'emergency-number-test-mode', '-a', TEST_EMERGENCY);
  await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
  await adb('shell', 'wm', 'dismiss-keyguard');
});

after(async () => {
  await endEveryCall();
  await adb('shell', 'cmd', 'phone', 'emergency-number-test-mode', '-c');
});

/** The dialer in front, the screen woken first: after a reboot an earlier suite left, it may have gone dark. */
async function openDialer(): Promise<void> {
  await waitFor(
    'the dialer in front',
    async () => {
      await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
      await adb('shell', 'wm', 'dismiss-keyguard');
      await adb('shell', 'am', 'start', '-n', 'io.github.frozik.smartdialer/.app.MainActivity');
      return dialerInFront();
    },
    Boolean,
    CALL_TIMEOUT_MS
  );
}

describe('emergency calls', () => {
  e2eTest(
    'a callback from emergency services rings at once past the filter, and the journal says why',
    CALL_LIMIT_MS,
    async () => {
      const number = freshNumber();
      await holdForName(HOLD_MS);
      await ringFromTestline(number, { emergencyCallback: true });
      const calls = await waitFor(
        'the call',
        dialerCalls,
        found => found.length === 1,
        CALL_TIMEOUT_MS
      );
      await endTestlineCalls();
      await noCalls();
      const rows = await waitFor(
        'the journal row',
        dialerLedger,
        found => found[0]?.number === number,
        CALL_TIMEOUT_MS
      );

      assert.deepEqual([calls[0]?.phase, rows[0]?.bypass], ['Ringing', 'CALLBACK_MODE']);
    }
  );

  e2eTest(
    'a call from an emergency number is the phone own dialer to draw, never the dialer',
    CALL_LIMIT_MS,
    async () => {
      await adb('emu', 'gsm', 'call', TEST_EMERGENCY);
      await waitFor(
        'the system dialer on the call',
        systemDialerDrawsCall,
        Boolean,
        CALL_TIMEOUT_MS
      );
      const ours = await dialerCalls();
      await adb('emu', 'gsm', 'cancel', TEST_EMERGENCY);
      await endEveryCall();

      assert.equal(ours.length, 0);
    }
  );

  e2eTest(
    'the keypad tells an emergency number; the phone own dialer draws the call, the dialer leads back to it and warns of the filter',
    CALL_LIMIT_MS,
    async () => {
      await adb(
        'shell',
        'am',
        'start',
        '-a',
        'android.intent.action.DIAL',
        '-d',
        `tel:${TEST_EMERGENCY}`
      );
      await waitFor('the dialer in front', dialerInFront, Boolean, CALL_TIMEOUT_MS);
      await waitFor(
        'the emergency tag',
        () => taggedOnScreen('dialpad.emergency'),
        count => count === 1,
        CALL_TIMEOUT_MS
      );

      await tapTagged('dialpad.call');
      await waitFor('the system dialer in front', systemDialerInFront, Boolean, CALL_TIMEOUT_MS);
      const mark = await emergencyMark();
      const oursDuringCall = await dialerCalls();

      await openDialer();
      await tapTagged('shell.elsewhere');
      await waitFor(
        'the system dialer in front again',
        systemDialerInFront,
        Boolean,
        CALL_TIMEOUT_MS
      );

      await endEveryCall();
      await openDialer();
      await tapTagged('promo.emergency.hide');
      await waitFor(
        'the warning hidden',
        () => taggedOnScreen('promo.emergency'),
        count => count === 0,
        CALL_TIMEOUT_MS
      );

      assert.deepEqual([mark?.source, oursDuringCall.length], ['DIALER', 0]);
    }
  );
});
