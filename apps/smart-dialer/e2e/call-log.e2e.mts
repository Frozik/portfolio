import assert from 'node:assert/strict';
import { describe } from 'node:test';

import { adb, waitFor } from '@frozik/tooling/src/android-e2e/device.ts';
import { defineE2eTest } from '@frozik/tooling/src/android-e2e/e2e-test.ts';

import {
  CALL_TIMEOUT_MS,
  dialerCalls,
  dialerInFront,
  dialerLog,
  dialerMissedNotice,
  endTestlineCalls,
  freshNumber,
  longPressTagged,
  noCalls,
  ringFromTestline,
  taggedOnScreen,
  tapTagged,
} from './support/phone.mts';

const CALL_LIMIT_MS = 90_000;

const e2eTest = defineE2eTest(async () => {
  await endTestlineCalls();
  await noCalls();
  await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
  await adb('shell', 'wm', 'dismiss-keyguard');
  await adb('shell', 'input', 'keyevent', 'KEYCODE_HOME');
});

/** Rings the dialer from a fresh number and lets the call go unanswered. */
async function missedCall(number: string): Promise<void> {
  await ringFromTestline(number);
  await waitFor('the call ringing', dialerCalls, calls => calls.length === 1, CALL_TIMEOUT_MS);
  await endTestlineCalls('missed');
  await noCalls();
}

describe('the call log', () => {
  e2eTest(
    'a missed call heads the log as missed, and Home shows the log',
    CALL_LIMIT_MS,
    async () => {
      const number = freshNumber();
      await missedCall(number);

      const log = await waitFor(
        'the missed call logged',
        dialerLog,
        rows => rows[0]?.number === number,
        CALL_TIMEOUT_MS
      );
      assert.equal(log[0]?.kind, 'MISSED');

      await adb('shell', 'am', 'start', '-n', 'io.github.frozik.smartdialer/.app.MainActivity');
      await waitFor('the dialer in front', dialerInFront, Boolean, CALL_TIMEOUT_MS);
      await waitFor(
        'rows of the log on Home',
        () => taggedOnScreen('log.row'),
        rows => rows > 0,
        CALL_TIMEOUT_MS
      );
    }
  );

  e2eTest(
    "a missed call posts the dialer's own notification, which the log seen takes away",
    CALL_LIMIT_MS,
    async () => {
      await missedCall(freshNumber());
      await waitFor('the missed-call notification', dialerMissedNotice, Boolean, CALL_TIMEOUT_MS);

      await adb('shell', 'am', 'start', '-n', 'io.github.frozik.smartdialer/.app.MainActivity');
      await waitFor(
        'the notification gone',
        dialerMissedNotice,
        posted => !posted,
        CALL_TIMEOUT_MS
      );
    }
  );

  e2eTest(
    'the menu of a line blocks its number in the phone, unblocks it, and deletes the line',
    CALL_LIMIT_MS,
    async () => {
      const number = freshNumber();
      await missedCall(number);
      await waitFor(
        'the missed call logged',
        dialerLog,
        rows => rows[0]?.number === number,
        CALL_TIMEOUT_MS
      );
      await adb('shell', 'am', 'start', '-n', 'io.github.frozik.smartdialer/.app.MainActivity');
      await waitFor('the dialer in front', dialerInFront, Boolean, CALL_TIMEOUT_MS);

      await longPressTagged('log.row');
      await tapTagged('log.menu.block');
      await tapTagged('log.block.confirm');
      await waitFor(
        'the number blocked',
        dialerLog,
        rows => rows[0]?.blocked === true,
        CALL_TIMEOUT_MS
      );

      await longPressTagged('log.row');
      await tapTagged('log.menu.unblock');
      await waitFor(
        'the number unblocked',
        dialerLog,
        rows => rows[0]?.blocked === false,
        CALL_TIMEOUT_MS
      );

      await longPressTagged('log.row');
      await tapTagged('log.menu.delete');
      await waitFor(
        'the line gone',
        dialerLog,
        rows => rows[0]?.number !== number,
        CALL_TIMEOUT_MS
      );
    }
  );

  e2eTest('clearing the history from the menu empties the log', CALL_LIMIT_MS, async () => {
    await missedCall(freshNumber());
    await waitFor('the missed call logged', dialerLog, rows => rows.length > 0, CALL_TIMEOUT_MS);
    await adb('shell', 'am', 'start', '-n', 'io.github.frozik.smartdialer/.app.MainActivity');
    await waitFor('the dialer in front', dialerInFront, Boolean, CALL_TIMEOUT_MS);

    await tapTagged('shell.menu');
    await tapTagged('menu.clear-log');
    await tapTagged('menu.clear-log.confirm');
    await waitFor('the log empty', dialerLog, rows => rows.length === 0, CALL_TIMEOUT_MS);
  });

  e2eTest(
    'deleting the history from its menu takes every call with the number out of the log',
    CALL_LIMIT_MS,
    async () => {
      const number = freshNumber();
      await missedCall(number);
      await missedCall(number);
      await waitFor(
        'the calls logged',
        dialerLog,
        rows => rows[0]?.number === number && rows[0]?.count === 2,
        CALL_TIMEOUT_MS
      );
      await adb('shell', 'am', 'start', '-n', 'io.github.frozik.smartdialer/.app.MainActivity');
      await waitFor('the dialer in front', dialerInFront, Boolean, CALL_TIMEOUT_MS);

      await tapTagged('log.row');
      await tapTagged('log.action.history');
      await tapTagged('history.more');
      await tapTagged('history.menu.delete');
      await waitFor(
        'the calls gone',
        dialerLog,
        rows => rows.every(row => row.number !== number),
        CALL_TIMEOUT_MS
      );
    }
  );

  e2eTest('a reminder to call back is posted when it falls due', CALL_LIMIT_MS, async () => {
    await adb(
      'shell',
      'am',
      'broadcast',
      '-n',
      'io.github.frozik.smartdialer/.app.e2e.E2eCommands',
      '--es',
      'command',
      'remind-now'
    );
    await waitFor('the reminder', reminderPosted, Boolean, CALL_TIMEOUT_MS);
  });
});

/** Whether a reminder to call back is among the dialer's notifications. */
async function reminderPosted(): Promise<boolean> {
  const dump = await adb('shell', 'dumpsys', 'notification', '--noredact');
  return dump
    .split('NotificationRecord(')
    .some(
      record =>
        record.includes('pkg=io.github.frozik.smartdialer ') &&
        record.includes('channel=reminders_v1')
    );
}
