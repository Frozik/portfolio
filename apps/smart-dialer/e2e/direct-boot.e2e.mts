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
  screenUnlocked,
} from './support/phone.mts';

const DIALER = 'io.github.frozik.smartdialer';
const PROBE = 'io.github.frozik.smartdialer.probe';
const PIN = '1234';
const BOOT_LIMIT_MS = 420_000;
/** A loaded two-core emulator takes a minute or two to boot to its lock screen. */
const BOOT_TIMEOUT_MS = 240_000;
/** Just booted, the credential storage opens late. */
const UNLOCK_TIMEOUT_MS = 90_000;

const e2eTest = defineE2eTest(async () => {
  await endTestlineCalls();
  await noCalls();
});

// Clearing the PIN opens the credential storage as well: a test that failed before its own unlock
// must not leave every later suite on a locked phone. The reboot also put the probe's
// MANAGE_ONGOING_CALLS back to default, and Telecom binds the probe only while it is allowed.
after(async () => {
  await quietly('shell', 'locksettings', 'clear', '--old', PIN);
  await adb('shell', 'appops', 'set', PROBE, 'MANAGE_ONGOING_CALLS', 'allow');
  await waitFor('the phone unlocked', credentialStorageOpen, Boolean, UNLOCK_TIMEOUT_MS);
  await screenUnlocked();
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

/**
 * Opens the credential storage the way the bouncer does, by checking the PIN with LockSettings.
 * Typed on the bouncer just after a boot, the PIN lost keys and read as wrong.
 */
async function unlock(): Promise<void> {
  await waitFor(
    'the phone unlocked',
    async () => {
      if (await credentialStorageOpen()) {
        return true;
      }
      await quietly('shell', 'locksettings', 'verify', '--old', PIN);
      return credentialStorageOpen();
    },
    Boolean,
    UNLOCK_TIMEOUT_MS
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
