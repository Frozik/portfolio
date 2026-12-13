import assert from 'node:assert/strict';
import { after, before, describe } from 'node:test';

import { adb, waitFor } from '@frozik/tooling/src/android-e2e/device.ts';
import { defineE2eTest } from '@frozik/tooling/src/android-e2e/e2e-test.ts';

import {
  CALL_TIMEOUT_MS,
  addContact,
  dialerCalls,
  dialerInFront,
  dialerLedger,
  dialerLog,
  endTestlineCalls,
  freshNumber,
  longPressTagged,
  noCalls,
  removeContact,
  resultData,
  ringFromTestline,
  taggedOnScreen,
  tapTagged,
} from './support/phone.mts';

const DIALER = 'io.github.frozik.smartdialer';
const SCREENING_ROLE = 'android.app.role.CALL_SCREENING';
const FILTER_LIMIT_MS = 90_000;
/** The network's name comes this long after the call, inside the wait for it. */
const NAME_AFTER_MS = 500;
/** `09:00`: what a time field holds. */
const TIME_LENGTH = 5;

/** Puts in force a ruleset turning `blocked` away — answering a contact with `reply` — or none without it (test builds only). */
async function installRuleset(blocked?: string, reply?: string): Promise<void> {
  await adb(
    'shell',
    'am',
    'broadcast',
    '-n',
    `${DIALER}/.app.e2e.E2eCommands`,
    '--es',
    'command',
    'ruleset',
    ...(blocked === undefined ? [] : ['--es', 'number', blocked]),
    ...(reply === undefined ? [] : ['--es', 'reply', `'${reply}'`])
  );
}

const e2eTest = defineE2eTest(async () => {
  await endTestlineCalls();
  await noCalls();
});

before(async () => {
  await adb('shell', 'cmd', 'role', 'add-role-holder', SCREENING_ROLE, DIALER);
});

after(async () => {
  await installRuleset();
  await adb('shell', 'cmd', 'role', 'remove-role-holder', SCREENING_ROLE, DIALER);
});

describe('the filter inside the dialer', () => {
  e2eTest(
    'with the screening role, a number in a blocking group is turned away before it rings, and journalled with its group',
    FILTER_LIMIT_MS,
    async () => {
      const number = freshNumber();
      await installRuleset(number);
      await ringFromTestline(number);

      const rows = await waitFor(
        'the rejection journalled',
        dialerLedger,
        ledger => ledger.some(row => row.number === number),
        CALL_TIMEOUT_MS
      );
      const row = rows.find(entry => entry.number === number);
      assert.deepEqual(
        [row?.verdict, row?.firstStage, row?.groupId],
        ['REJECT', 'OURS', 'blocked']
      );
      assert.equal((await dialerCalls()).length, 0);
    }
  );

  e2eTest(
    'the menu opens the filter, listing the groups of the rules in force',
    FILTER_LIMIT_MS,
    async () => {
      await installRuleset(freshNumber());
      await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
      await adb('shell', 'wm', 'dismiss-keyguard');
      await adb('shell', 'am', 'start', '-n', `${DIALER}/.app.MainActivity`);
      await waitFor('the dialer in front', dialerInFront, Boolean, CALL_TIMEOUT_MS);
      await tapTagged('shell.menu');
      await tapTagged('menu.filter');
      await waitFor(
        'the three groups',
        () => taggedOnScreen('filter.group'),
        groups => groups === 3,
        CALL_TIMEOUT_MS
      );
      await adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
    }
  );

  e2eTest(
    'a group made in the dialer, a number added to it, turns that number away and lists the call',
    FILTER_LIMIT_MS,
    async () => {
      const number = freshNumber();
      await installRuleset();
      await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
      await adb('shell', 'wm', 'dismiss-keyguard');
      await adb('shell', 'am', 'start', '-n', `${DIALER}/.app.MainActivity`);
      await waitFor('the dialer in front', dialerInFront, Boolean, CALL_TIMEOUT_MS);
      await tapTagged('shell.menu');
      await tapTagged('menu.filter');
      await tapTagged('filter.add-group');
      await tapTagged('filter.name.field');
      await adb('shell', 'input', 'text', 'Couriers');
      await tapTagged('filter.name.done');
      await waitFor(
        'the new group',
        () => taggedOnScreen('filter.group'),
        groups => groups === 3,
        CALL_TIMEOUT_MS
      );
      await tapTagged('filter.group');
      await tapTagged('filter.group.add-number');
      await tapTagged('filter.number.field');
      await adb('shell', 'input', 'text', number);
      await tapTagged('filter.number.add');
      await waitFor(
        'the number in the group',
        () => taggedOnScreen('filter.member'),
        Boolean,
        CALL_TIMEOUT_MS
      );
      await adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
      await adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');

      await ringFromTestline(number);
      const rows = await waitFor(
        'the rejection journalled',
        dialerLedger,
        ledger => ledger.some(row => row.number === number),
        CALL_TIMEOUT_MS
      );
      assert.equal(rows.find(entry => entry.number === number)?.verdict, 'REJECT');
      await waitFor(
        'the log line marked with the group',
        dialerLog,
        log => log.some(line => line.number === number && line.filterGroup === 'Couriers'),
        CALL_TIMEOUT_MS
      );

      await adb('shell', 'am', 'start', '-n', `${DIALER}/.app.MainActivity`);
      await waitFor('the dialer in front', dialerInFront, Boolean, CALL_TIMEOUT_MS);
      await tapTagged('shell.menu');
      await tapTagged('menu.filter');
      await tapTagged('filter.group');
      await waitFor(
        'the call in the group',
        () => taggedOnScreen('filter.group.call'),
        calls => calls === 1,
        CALL_TIMEOUT_MS
      );
      await adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
      await adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
    }
  );

  e2eTest(
    'a name mask holds the call for the network name, and the name that comes turns the caller away',
    FILTER_LIMIT_MS,
    async () => {
      const number = freshNumber();
      await installRuleset();
      await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
      await adb('shell', 'wm', 'dismiss-keyguard');
      await adb('shell', 'am', 'start', '-n', `${DIALER}/.app.MainActivity`);
      await waitFor('the dialer in front', dialerInFront, Boolean, CALL_TIMEOUT_MS);
      await tapTagged('shell.menu');
      await tapTagged('menu.filter');
      await tapTagged('filter.add-group');
      await tapTagged('filter.name.field');
      await adb('shell', 'input', 'text', 'Couriers');
      await tapTagged('filter.name.done');
      await waitFor(
        'the new group',
        () => taggedOnScreen('filter.group'),
        groups => groups === 3,
        CALL_TIMEOUT_MS
      );
      await tapTagged('filter.group');
      await tapTagged('filter.group.add-name');
      await tapTagged('filter.number.field');
      await adb('shell', 'input', 'text', "'Kurier*'");
      await tapTagged('filter.number.add');
      await waitFor(
        'the mask in the group',
        () => taggedOnScreen('filter.member'),
        Boolean,
        CALL_TIMEOUT_MS
      );
      await adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
      await adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');

      await ringFromTestline(number, { name: 'Kurier Express', nameAfterMs: NAME_AFTER_MS });
      const rows = await waitFor(
        'the call journalled',
        dialerLedger,
        ledger => ledger.some(row => row.number === number),
        CALL_TIMEOUT_MS
      );
      const row = rows.find(entry => entry.number === number);
      assert.deepEqual([row?.verdict, row?.firstStage], ['REJECT', 'NOT_OURS']);
    }
  );

  e2eTest(
    '«To group…» on a log line puts the number into a rejecting group, and its next call is turned away',
    FILTER_LIMIT_MS,
    async () => {
      const number = freshNumber();
      await installRuleset(freshNumber());
      await ringFromTestline(number);
      await waitFor('the call ringing', dialerCalls, calls => calls.length === 1, CALL_TIMEOUT_MS);
      await endTestlineCalls('missed');
      await noCalls();
      await waitFor(
        'the missed call logged',
        dialerLog,
        rows => rows[0]?.number === number,
        CALL_TIMEOUT_MS
      );
      await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
      await adb('shell', 'wm', 'dismiss-keyguard');
      await adb('shell', 'am', 'start', '-n', `${DIALER}/.app.MainActivity`);
      await waitFor('the dialer in front', dialerInFront, Boolean, CALL_TIMEOUT_MS);

      await longPressTagged('log.row');
      await tapTagged('log.menu.group');
      await tapTagged('group-sheet.group');
      await waitFor(
        'the sheet gone',
        () => taggedOnScreen('group-sheet'),
        shown => shown === 0,
        CALL_TIMEOUT_MS
      );

      await ringFromTestline(number);
      await waitFor(
        'the next call turned away',
        dialerLedger,
        ledger => ledger.some(row => row.number === number && row.verdict === 'REJECT'),
        CALL_TIMEOUT_MS
      );
    }
  );

  e2eTest(
    'while the filter is paused, a number of a rejecting group rings',
    FILTER_LIMIT_MS,
    async () => {
      const number = freshNumber();
      await installRuleset(number);
      await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
      await adb('shell', 'wm', 'dismiss-keyguard');
      await adb('shell', 'am', 'start', '-n', `${DIALER}/.app.MainActivity`);
      await waitFor('the dialer in front', dialerInFront, Boolean, CALL_TIMEOUT_MS);
      await tapTagged('shell.menu');
      await tapTagged('menu.filter');
      await tapTagged('filter.pause');
      await adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');

      await ringFromTestline(number);
      await waitFor(
        'the call ringing',
        dialerCalls,
        calls => calls.some(call => call.phase === 'Ringing'),
        CALL_TIMEOUT_MS
      );
    }
  );

  e2eTest(
    'a contact turned away by a group with a reply gets the SMS',
    FILTER_LIMIT_MS,
    async () => {
      const number = freshNumber();
      const contact = await addContact('Quintus Antwoord', number);
      try {
        await adb('shell', 'pm', 'grant', DIALER, 'android.permission.SEND_SMS');
        await installRuleset(number, 'In a meeting, I will call back');
        const before = await autoReplies();
        await ringFromTestline(number);
        await waitFor(
          'the SMS sent',
          autoReplies,
          answered => answered === before + 1,
          CALL_TIMEOUT_MS
        );
      } finally {
        await removeContact(contact);
      }
    }
  );

  e2eTest(
    '«Check a number» says that a number of a rejecting group would be turned away',
    FILTER_LIMIT_MS,
    async () => {
      const number = freshNumber();
      await installRuleset(number);
      await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
      await adb('shell', 'wm', 'dismiss-keyguard');
      await adb('shell', 'am', 'start', '-n', `${DIALER}/.app.MainActivity`);
      await waitFor('the dialer in front', dialerInFront, Boolean, CALL_TIMEOUT_MS);
      await tapTagged('shell.menu');
      await tapTagged('menu.filter');
      await tapTagged('filter.check');
      await tapTagged('filter.check.number');
      await adb('shell', 'input', 'text', number);
      await tapTagged('filter.check.go');
      await waitFor(
        'the answer',
        () => taggedOnScreen('filter.check.answer'),
        Boolean,
        CALL_TIMEOUT_MS
      );
      await adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
    }
  );

  e2eTest(
    'a stranger missed offers «To group…» in its notification, which opens the groups',
    FILTER_LIMIT_MS,
    async () => {
      const number = freshNumber();
      await installRuleset(freshNumber());
      await adb('shell', 'input', 'keyevent', 'KEYCODE_HOME');
      await ringFromTestline(number);
      await waitFor('the call ringing', dialerCalls, calls => calls.length === 1, CALL_TIMEOUT_MS);
      await endTestlineCalls('missed');
      await noCalls();
      await waitFor(
        'the notification with three actions',
        missedNoticeActions,
        actions => actions === 3,
        CALL_TIMEOUT_MS
      );
      await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
      await adb('shell', 'wm', 'dismiss-keyguard');
      await adb(
        'shell',
        'am',
        'start',
        '-a',
        'io.github.frozik.smartdialer.action.TO_GROUP',
        '-p',
        DIALER,
        '--es',
        'number',
        number
      );
      await waitFor(
        'the groups sheet',
        () => taggedOnScreen('group-sheet'),
        Boolean,
        CALL_TIMEOUT_MS
      );
      await adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
    }
  );

  e2eTest(
    'a rejection is counted in the summary, which opens the filter and is cleared there',
    FILTER_LIMIT_MS,
    async () => {
      const number = freshNumber();
      await installRuleset(number);
      await ringFromTestline(number);
      await waitFor('the rejection counted', rejections, count => count > 0, CALL_TIMEOUT_MS);
      await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
      await adb('shell', 'wm', 'dismiss-keyguard');
      await adb(
        'shell',
        'am',
        'start',
        '-a',
        'io.github.frozik.smartdialer.action.OPEN_FILTER',
        '-p',
        DIALER
      );
      await waitFor('the filter', () => taggedOnScreen('filter.screen'), Boolean, CALL_TIMEOUT_MS);
      await waitFor('the summary cleared', rejections, count => count === 0, CALL_TIMEOUT_MS);
      await adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
    }
  );

  e2eTest(
    'a group whose schedule leaves out the hour now lets its number ring',
    FILTER_LIMIT_MS,
    async () => {
      const number = freshNumber();
      await installRuleset();
      await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
      await adb('shell', 'wm', 'dismiss-keyguard');
      await adb('shell', 'am', 'start', '-n', `${DIALER}/.app.MainActivity`);
      await waitFor('the dialer in front', dialerInFront, Boolean, CALL_TIMEOUT_MS);
      await tapTagged('shell.menu');
      await tapTagged('menu.filter');
      await tapTagged('filter.add-group');
      await tapTagged('filter.name.field');
      await adb('shell', 'input', 'text', 'Nights');
      await tapTagged('filter.name.done');
      await waitFor(
        'the new group',
        () => taggedOnScreen('filter.group'),
        groups => groups === 3,
        CALL_TIMEOUT_MS
      );
      await tapTagged('filter.group');
      await tapTagged('filter.group.add-number');
      await tapTagged('filter.number.field');
      await adb('shell', 'input', 'text', number);
      await tapTagged('filter.number.add');
      await waitFor(
        'the number in the group',
        () => taggedOnScreen('filter.member'),
        Boolean,
        CALL_TIMEOUT_MS
      );

      const hour = Number((await adb('shell', 'date', '+%H')).trim());
      await tapTagged('filter.group.schedule');
      await replaceText('filter.schedule.from', `${String((hour + 2) % 24).padStart(2, '0')}:00`);
      await replaceText('filter.schedule.to', `${String((hour + 3) % 24).padStart(2, '0')}:00`);
      await tapTagged('filter.schedule.done');
      await adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
      await adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');

      await ringFromTestline(number);
      await waitFor(
        'the call ringing',
        dialerCalls,
        calls => calls.some(call => call.phase === 'Ringing'),
        CALL_TIMEOUT_MS
      );
    }
  );
  e2eTest(
    'without the dialer role, the dialer only filters: a blocked number is still turned away',
    FILTER_LIMIT_MS,
    async () => {
      const number = freshNumber();
      await installRuleset(number);
      await adb('shell', 'cmd', 'role', 'remove-role-holder', 'android.app.role.DIALER', DIALER);
      try {
        await ringFromTestline(number);
        await waitFor(
          'the rejection journalled',
          dialerLedger,
          ledger => ledger.some(row => row.number === number && row.verdict === 'REJECT'),
          CALL_TIMEOUT_MS
        );
      } finally {
        await endTestlineCalls();
        await adb('shell', 'cmd', 'role', 'add-role-holder', 'android.app.role.DIALER', DIALER);
      }
    }
  );
});

/** Puts new text in a field: the old text deleted from its end. */
async function replaceText(tag: string, text: string): Promise<void> {
  await tapTagged(tag);
  await adb('shell', 'input', 'keyevent', 'KEYCODE_MOVE_END');
  for (let index = 0; index < TIME_LENGTH; index++) {
    await adb('shell', 'input', 'keyevent', 'KEYCODE_DEL');
  }
  await adb('shell', 'input', 'text', text);
}

/** How many rejections the summary counts now (test builds only). */
async function rejections(): Promise<number> {
  const output = await adb(
    'shell',
    'am',
    'broadcast',
    '-n',
    `${DIALER}/.app.e2e.E2eCommands`,
    '--es',
    'command',
    'rejections'
  );
  return resultData<{ readonly count: number }>(output).count;
}

/** How many actions the dialer's missed-call notification offers. */
async function missedNoticeActions(): Promise<number> {
  const dump = await adb('shell', 'dumpsys', 'notification', '--noredact');
  const block = dump
    .split('NotificationRecord(')
    .find(record => record.includes(`pkg=${DIALER} `) && record.includes('channel=missed_v1'));
  return Number(/actions=\{?(\d+)/u.exec(block ?? '')?.[1] ?? 0);
}

/** How many numbers the dialer ever answered by SMS (test builds only). */
async function autoReplies(): Promise<number> {
  const output = await adb(
    'shell',
    'am',
    'broadcast',
    '-n',
    `${DIALER}/.app.e2e.E2eCommands`,
    '--es',
    'command',
    'auto-replies'
  );
  return resultData<{ readonly answered: number }>(output).answered;
}
