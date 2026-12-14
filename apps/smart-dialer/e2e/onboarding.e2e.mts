import assert from 'node:assert/strict';
import { after, describe } from 'node:test';

import { adb, waitFor } from '@frozik/tooling/src/android-e2e/device.ts';
import { defineE2eTest } from '@frozik/tooling/src/android-e2e/e2e-test.ts';

import {
  CALL_TIMEOUT_MS,
  dialerHoldsRole,
  screenUnlocked,
  taggedOnScreen,
  tapTagged,
} from './support/phone.mts';

const DIALER = 'io.github.frozik.smartdialer';
const FIRST_START_LIMIT_MS = 120_000;
const DIALER_TASK = /A=\d+:io\.github\.frozik\.smartdialer[\s}]/;
const TASK_KILLED = /Destroy timeout of remove-task.*A=\d+:io\.github\.frozik\.smartdialer\}/;

async function deviceTime(): Promise<string> {
  return (await adb('shell', "date '+%m-%d %H:%M:%S.000'")).trim();
}

/** The old task is gone, or the system gave up waiting for it and killed what ran in it. */
async function oldTaskSettled(since: string): Promise<boolean> {
  if (!DIALER_TASK.test(await adb('shell', 'dumpsys', 'activity', 'activities'))) {
    return true;
  }
  return TASK_KILLED.test(await adb('logcat', '-d', '-T', since, '-s', 'ActivityTaskManager'));
}

/**
 * As after a fresh install: no data, no role, battery limits on. `pm clear` removes the dialer's
 * task after it returns, sometimes only after a timeout that kills what runs in it — a start in
 * between is killed with the old task.
 */
async function freshStart(): Promise<void> {
  const cleared = await deviceTime();
  await adb('shell', 'pm', 'clear', DIALER);
  await waitFor(
    "the dialer's old task settled",
    () => oldTaskSettled(cleared),
    Boolean,
    CALL_TIMEOUT_MS
  );
  await adb('shell', 'cmd', 'role', 'remove-role-holder', 'android.app.role.DIALER', DIALER);
  await adb('shell', 'dumpsys', 'deviceidle', 'whitelist', `-${DIALER}`);
  await screenUnlocked();
}

const e2eTest = defineE2eTest(freshStart);

after(async () => {
  await adb('shell', 'cmd', 'role', 'add-role-holder', 'android.app.role.DIALER', DIALER);
  await adb('shell', 'dumpsys', 'deviceidle', 'whitelist', `+${DIALER}`);
});

describe('the first start', () => {
  e2eTest(
    "tells what changes and asks Android for the role; turned down, it offers to keep the phone's dialer and opens as the filter alone",
    FIRST_START_LIMIT_MS,
    async () => {
      await adb('shell', 'am', 'start', '-n', `${DIALER}/.app.MainActivity`);
      await tapTagged('onboarding.primary');
      await tapTagged('onboarding.primary');
      await waitFor(
        "Android's question about the phone app",
        () => taggedOnScreen('com.android.permissioncontroller:id/title'),
        shown => shown > 0,
        CALL_TIMEOUT_MS
      );
      await adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');

      await tapTagged('onboarding.secondary');
      await waitFor(
        'the filter alone',
        () => taggedOnScreen('filter-only'),
        shown => shown > 0,
        CALL_TIMEOUT_MS
      );
      assert.equal(await dialerHoldsRole(), false);
    }
  );
});
