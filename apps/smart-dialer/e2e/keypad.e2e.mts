import { describe } from 'node:test';

import { adb, waitFor } from '@frozik/tooling/src/android-e2e/device.ts';
import { defineE2eTest } from '@frozik/tooling/src/android-e2e/e2e-test.ts';

import {
  CALL_TIMEOUT_MS,
  dialerCalls,
  hangUpAll,
  longPressTagged,
  noCalls,
  taggedOnScreen,
  tapTagged,
} from './support/phone.mts';

const KEYPAD_LIMIT_MS = 60_000;
const DIALER = 'io.github.frozik.smartdialer';
/** A number the emulator's modem connects. */
const SPEED_DIAL_NUMBER = '0612345675';

const e2eTest = defineE2eTest(async () => {
  await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
  await adb('shell', 'wm', 'dismiss-keyguard');
  await adb('shell', 'am', 'start', '-a', 'android.intent.action.DIAL', '-d', 'tel:');
  await waitFor('the keypad', () => taggedOnScreen('dialpad.key.1'), Boolean, CALL_TIMEOUT_MS);
});

async function type(keys: string): Promise<void> {
  for (const key of keys) {
    await tapTagged(`dialpad.key.${key}`);
  }
}

describe('the keypad', () => {
  e2eTest(
    'star hash zero six hash answers at once with the IMEI dialog',
    KEYPAD_LIMIT_MS,
    async () => {
      await type('*#06#');
      await waitFor(
        'the IMEI dialog',
        () => taggedOnScreen('dialpad.imei'),
        Boolean,
        CALL_TIMEOUT_MS
      );
      await adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
    }
  );

  e2eTest('a long press on a key with a speed-dial number calls it', KEYPAD_LIMIT_MS, async () => {
    await adb(
      'shell',
      'am',
      'broadcast',
      '-n',
      `${DIALER}/.app.e2e.E2eCommands`,
      '--es',
      'command',
      'speed-dial',
      '--es',
      'key',
      '2',
      '--es',
      'number',
      SPEED_DIAL_NUMBER
    );
    try {
      await longPressTagged('dialpad.key.2');
      await waitFor('the call placed', dialerCalls, calls => calls.length === 1, CALL_TIMEOUT_MS);
    } finally {
      await hangUpAll();
      await noCalls();
      await adb(
        'shell',
        'am',
        'broadcast',
        '-n',
        `${DIALER}/.app.e2e.E2eCommands`,
        '--es',
        'command',
        'speed-dial',
        '--es',
        'key',
        '2',
        '--es',
        'number',
        "''"
      );
    }
  });

  e2eTest(
    'a number copied to the clipboard is offered in the empty field, and pasted on a tap',
    KEYPAD_LIMIT_MS,
    async () => {
      await adb(
        'shell',
        'am',
        'broadcast',
        '-n',
        `${DIALER}/.app.e2e.E2eCommands`,
        '--es',
        'command',
        'clip'
      );
      await adb('shell', 'am', 'start', '-a', 'android.intent.action.DIAL', '-d', 'tel:');
      await tapTagged('dialpad.paste');
      await waitFor(
        'the number in the field',
        () => taggedOnScreen('dialpad.backspace'),
        Boolean,
        CALL_TIMEOUT_MS
      );
    }
  );
});
