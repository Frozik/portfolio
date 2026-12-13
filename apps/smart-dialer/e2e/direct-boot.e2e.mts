import assert from 'node:assert/strict';
import { after, describe } from 'node:test';

import { adb, waitFor } from '@frozik/tooling/src/android-e2e/device.ts';
import { defineE2eTest } from '@frozik/tooling/src/android-e2e/e2e-test.ts';

import {
  CALL_TIMEOUT_MS,
  callScreenInFront,
  dialerCalls,
  dialerMissedNotice,
  endTestlineCalls,
  freshNumber,
  noCalls,
} from './support/phone.mts';

const DIALER = 'io.github.frozik.smartdialer';
const PIN = '1234';
const BOOT_LIMIT_MS = 300_000;
/** A loaded two-core emulator takes a minute or two to boot to its lock screen. */
const BOOT_TIMEOUT_MS = 240_000;

const e2eTest = defineE2eTest(async () => {
  await endTestlineCalls();
  await noCalls();
});

after(async () => {
  await unlock();
  await adb('shell', 'locksettings', 'clear', '--old', PIN);
});

/** What the device answers while it reboots is nothing, not an error. */
async function quietly(...args: readonly string[]): Promise<string> {
  try {
    return (await adb(...args)).trim();
  } catch {
    return '';
  }
}

/** The kernel's id of this boot: a new one after each reboot, none while the device is down. */
async function bootId(): Promise<string> {
  return quietly('shell', 'cat', '/proc/sys/kernel/random/boot_id');
}

async function credentialStorageOpen(): Promise<boolean> {
  return (await quietly('shell', 'getprop', 'sys.user.0.ce_available')) === 'true';
}

/** Types the PIN on the bouncer, again while the bouncer is still coming up. */
async function unlock(): Promise<void> {
  await waitFor(
    'the phone unlocked',
    async () => {
      if (await credentialStorageOpen()) {
        return true;
      }
      await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
      await adb('shell', 'wm', 'dismiss-keyguard');
      await adb('shell', 'input', 'text', PIN);
      await adb('shell', 'input', 'keyevent', 'KEYCODE_ENTER');
      return credentialStorageOpen();
    },
    Boolean,
    CALL_TIMEOUT_MS
  );
}

/** The dialer's process logs a StrictMode line for every reach for data closed until the first unlock. */
async function directBootViolations(): Promise<number> {
  const pid = await quietly('shell', 'pidof', DIALER);
  if (pid === '') {
    return 0;
  }
  const log = await adb('logcat', '-d', `--pid=${pid}`, '-s', 'StrictMode');
  return log.split('\n').filter(line => line.includes('StrictMode policy violation')).length;
}

describe('before the first unlock', () => {
  e2eTest(
    'after a reboot under a PIN a call rings on the dialer call screen, and a missed one is told from Telecom count',
    BOOT_LIMIT_MS,
    async () => {
      await adb('shell', 'locksettings', 'set-pin', PIN);
      const bootBefore = await bootId();
      await adb('reboot');
      await waitFor(
        'the phone booted again to its lock screen',
        async () =>
          (await bootId()) !== bootBefore &&
          (await quietly('shell', 'getprop', 'sys.boot_completed')) === '1',
        Boolean,
        BOOT_TIMEOUT_MS
      );
      const lockedAtStart = !(await credentialStorageOpen());

      const number = freshNumber();
      await adb('emu', 'gsm', 'call', number);
      await waitFor(
        'the call ringing',
        dialerCalls,
        calls => calls.some(call => call.phase === 'Ringing'),
        CALL_TIMEOUT_MS
      );
      await waitFor('the call screen in front', callScreenInFront, Boolean, CALL_TIMEOUT_MS);
      await adb('emu', 'gsm', 'cancel', number);
      await noCalls();
      await waitFor('the missed-call notification', dialerMissedNotice, Boolean, CALL_TIMEOUT_MS);
      const lockedThroughout = !(await credentialStorageOpen());
      const violations = await directBootViolations();

      await unlock();

      assert.deepEqual([lockedAtStart, lockedThroughout, violations], [true, true, 0]);
    }
  );
});
