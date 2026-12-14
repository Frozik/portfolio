import assert from 'node:assert/strict';
import { describe } from 'node:test';

import { adb, waitFor } from '@frozik/tooling/src/android-e2e/device.ts';
import { defineE2eTest } from '@frozik/tooling/src/android-e2e/e2e-test.ts';

import {
  answerRingingCall,
  CALL_TIMEOUT_MS,
  dialerCalls,
  dialerHoldsCallWakeLock,
  dialerLedger,
  dialerLog,
  dialerMissedNotice,
  dialerRingtonePlayers,
  dialerRingtonesPlaying,
  endTestlineCalls,
  freshNumber,
  noCalls,
  ringFromTestline,
  setRingerMode,
} from './support/phone.mts';

/** A call through the test line and its end: a hang, not a slow emulator, runs past this. */
const CALL_LIMIT_MS = 60_000;
const DIALER = 'io.github.frozik.smartdialer';
/** A number auto-redial is told was busy: the emulator's modem answers every outgoing call at once. */
const BUSY_NUMBER = '0612345679';

const e2eTest = defineE2eTest(async () => {
  await endTestlineCalls();
  await noCalls();
  await setRingerMode('NORMAL');
});

describe('the call path', () => {
  e2eTest(
    "a call on the test line reaches the dialer's in-call service, rings once the filter passes it, and falls silent when the caller gives up",
    CALL_LIMIT_MS,
    async () => {
      const number = freshNumber();
      await ringFromTestline(number);
      const ringing = await waitFor(
        'the call in the dialer',
        dialerCalls,
        calls => calls.length === 1 && calls[0]?.phase === 'Ringing',
        CALL_TIMEOUT_MS
      );
      await waitFor(
        'the ringtone',
        dialerRingtonesPlaying,
        playing => playing === 1,
        CALL_TIMEOUT_MS
      );
      const awakeWhileRinging = await dialerHoldsCallWakeLock();
      await endTestlineCalls('missed');
      await noCalls();
      await waitFor('silence', dialerRingtonesPlaying, playing => playing === 0, CALL_TIMEOUT_MS);
      const [row] = await waitFor(
        'the call in the journal',
        dialerLedger,
        rows => rows[0]?.number === number,
        CALL_TIMEOUT_MS
      );

      assert.deepEqual(
        ringing.map(call => [call.phase, call.numberShown]),
        [['Ringing', true]]
      );
      assert.equal(awakeWhileRinging, false);
      assert.deepEqual(
        [row?.verdict, row?.firstStage, row?.end, row?.handedOff, row?.nameWaitMs],
        ['PASS', 'NOT_OURS', 'MISSED', false, undefined]
      );
    }
  );

  e2eTest(
    'switching the ringer to vibrate while the call rings silences the ringtone, and switching back does not bring it back',
    CALL_LIMIT_MS,
    async () => {
      await ringFromTestline(freshNumber());
      await waitFor(
        'the ringtone',
        dialerRingtonesPlaying,
        playing => playing === 1,
        CALL_TIMEOUT_MS
      );
      await setRingerMode('VIBRATE');
      await waitFor('silence', dialerRingtonesPlaying, playing => playing === 0, CALL_TIMEOUT_MS);
      await setRingerMode('NORMAL');
      const calls = await dialerCalls();
      const playing = await dialerRingtonesPlaying();
      await endTestlineCalls('missed');
      await noCalls();

      assert.deepEqual([calls.map(call => call.phase), playing], [['Ringing'], 0]);
    }
  );

  e2eTest(
    'a second call while the first is talked on does not play the ringtone over the conversation',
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
      await waitFor(
        'the first ringtone stopped',
        dialerRingtonesPlaying,
        playing => playing === 0,
        CALL_TIMEOUT_MS
      );
      await ringFromTestline(freshNumber());
      const calls = await waitFor(
        'the second call',
        dialerCalls,
        found => found.length === 2 && found[1]?.phase === 'Ringing',
        CALL_TIMEOUT_MS
      );
      const playing = await dialerRingtonePlayers();
      await endTestlineCalls('remote');
      await noCalls();

      assert.deepEqual([calls.map(call => call.phase), playing], [['Active', 'Ringing'], []]);
    }
  );

  e2eTest(
    'with «Face down to silence» on, turning the ringing phone over silences it',
    CALL_LIMIT_MS,
    async () => {
      await adb(
        'shell',
        'am',
        'broadcast',
        '-n',
        `${DIALER}/.app.e2e.E2eCommands`,
        '--es',
        'command',
        'face-down',
        '--ez',
        'on',
        'true'
      );
      try {
        await adb('emu', 'sensor', 'set', 'acceleration', '0:0:9.8');
        await ringFromTestline(freshNumber());
        await waitFor(
          'the call ringing',
          dialerCalls,
          calls => calls.some(call => call.phase === 'Ringing'),
          CALL_TIMEOUT_MS
        );
        await waitFor(
          'the call silent',
          async () => {
            await adb('emu', 'sensor', 'set', 'acceleration', '0:0:9.8');
            await adb('emu', 'sensor', 'set', 'acceleration', '0:0:-9.8');
            return dialerCalls();
          },
          calls => calls.some(call => call.phase === 'Silent'),
          CALL_TIMEOUT_MS
        );
        await waitFor(
          'the call silent',
          dialerCalls,
          calls => calls.some(call => call.phase === 'Silent'),
          CALL_TIMEOUT_MS
        );
      } finally {
        await endTestlineCalls();
        await noCalls();
        await adb('emu', 'sensor', 'set', 'acceleration', '0:9.8:0');
        await adb(
          'shell',
          'am',
          'broadcast',
          '-n',
          `${DIALER}/.app.e2e.E2eCommands`,
          '--es',
          'command',
          'face-down',
          '--ez',
          'on',
          'false'
        );
      }
    }
  );

  e2eTest(
    'with «One ring» on, a stranger who hangs up within its seconds never rings and is no missed call',
    CALL_LIMIT_MS,
    async () => {
      await adb(
        'shell',
        'am',
        'broadcast',
        '-n',
        `${DIALER}/.app.e2e.E2eCommands`,
        '--es',
        'command',
        'one-ring',
        '--ez',
        'on',
        'true'
      );
      try {
        await adb('shell', 'am', 'start', '-W', '-n', `${DIALER}/.app.MainActivity`);
        await waitFor(
          'the missed calls seen',
          dialerMissedNotice,
          posted => !posted,
          CALL_TIMEOUT_MS
        );
        await adb('shell', 'input', 'keyevent', 'KEYCODE_HOME');
        const number = freshNumber();
        await ringFromTestline(number);
        const held = await waitFor(
          'the call held',
          dialerCalls,
          calls => calls.length === 1,
          CALL_TIMEOUT_MS
        );
        assert.notEqual(held[0]?.phase, 'Ringing');
        await endTestlineCalls('missed');
        await noCalls();
        await waitFor(
          'the call logged',
          dialerLog,
          rows => rows[0]?.number === number,
          CALL_TIMEOUT_MS
        );
        await waitFor(
          'no missed-call notification',
          dialerMissedNotice,
          posted => !posted,
          CALL_TIMEOUT_MS
        );
      } finally {
        await adb(
          'shell',
          'am',
          'broadcast',
          '-n',
          `${DIALER}/.app.e2e.E2eCommands`,
          '--es',
          'command',
          'one-ring',
          '--ez',
          'on',
          'false'
        );
      }
    }
  );

  e2eTest(
    'with «One ring» on, a stranger who stays past its seconds rings',
    CALL_LIMIT_MS,
    async () => {
      await adb(
        'shell',
        'am',
        'broadcast',
        '-n',
        `${DIALER}/.app.e2e.E2eCommands`,
        '--es',
        'command',
        'one-ring',
        '--ez',
        'on',
        'true'
      );
      try {
        await ringFromTestline(freshNumber());
        await waitFor(
          'the call ringing',
          dialerCalls,
          calls => calls.some(call => call.phase === 'Ringing'),
          CALL_TIMEOUT_MS
        );
      } finally {
        await endTestlineCalls();
        await noCalls();
        await adb(
          'shell',
          'am',
          'broadcast',
          '-n',
          `${DIALER}/.app.e2e.E2eCommands`,
          '--es',
          'command',
          'one-ring',
          '--ez',
          'on',
          'false'
        );
      }
    }
  );

  e2eTest(
    'auto-redial after a busy line shows its wait, and cancelling clears it',
    CALL_LIMIT_MS,
    async () => {
      await adb(
        'shell',
        'am',
        'broadcast',
        '-n',
        `${DIALER}/.app.e2e.E2eCommands`,
        '--es',
        'command',
        'redial-busy',
        '--es',
        'number',
        BUSY_NUMBER
      );
      await waitFor('the redial notice', redialPosted, Boolean, CALL_TIMEOUT_MS);
      await adb(
        'shell',
        'am',
        'broadcast',
        '-n',
        `${DIALER}/.app.e2e.E2eCommands`,
        '--es',
        'command',
        'auto-redial',
        '--ez',
        'on',
        'false'
      );
      await waitFor('the notice gone', redialPosted, posted => !posted, CALL_TIMEOUT_MS);
      await waitFor('no redial alarm left', redialAlarmSet, set => !set, CALL_TIMEOUT_MS);
    }
  );
});

/** Whether auto-redial's wait is among the dialer's notifications. */
async function redialPosted(): Promise<boolean> {
  const dump = await adb('shell', 'dumpsys', 'notification', '--noredact');
  return dump
    .split('NotificationRecord(')
    .some(record => record.includes(`pkg=${DIALER} `) && record.includes('channel=redial_v1'));
}

/** Whether an auto-redial try waits in the alarm manager. */
async function redialAlarmSet(): Promise<boolean> {
  const dump = await adb('shell', 'dumpsys', 'alarm');
  const pending = dump.slice(
    dump.indexOf('pending alarms:'),
    dump.indexOf('LazyAlarmStore stats:')
  );
  return pending.includes('REDIAL_TRY');
}
