import assert from 'node:assert/strict';
import { describe } from 'node:test';

import { adb, waitFor } from '@frozik/tooling/src/android-e2e/device.ts';
import { defineE2eTest } from '@frozik/tooling/src/android-e2e/e2e-test.ts';

import {
  CALL_TIMEOUT_MS,
  dialerCalls,
  dialerDiagnostics,
  endTestlineCalls,
  freshNumber,
  noCalls,
  ringFromTestline,
  telecomIdle,
} from './support/phone.mts';

const DIALER = 'io.github.frozik.smartdialer';
const CALL_LIMIT_MS = 240_000;
/** After the default dialer died, a call that comes before Telecom lets the system dialer go stays with it. */
const BACK_TO_DIALER_MS = 180_000;

/** Rings throwaway calls until one reaches the dialer again, so the next test starts from the usual phone. */
async function untilCallsReachTheDialer(): Promise<void> {
  await waitFor(
    'calls reaching the dialer again',
    async () => {
      await ringFromTestline(freshNumber());
      const reached = await waitFor(
        'the probe call',
        dialerCalls,
        calls => calls.length === 1,
        CALL_TIMEOUT_MS
      ).then(
        () => true,
        () => false
      );
      await endTestlineCalls('missed');
      await noCalls();
      await telecomIdle();
      return reached;
    },
    Boolean,
    BACK_TO_DIALER_MS
  );
}

const e2eTest = defineE2eTest(async () => {
  await endTestlineCalls();
  await noCalls();
});

async function dialerPid(): Promise<string> {
  return (await adb('shell', 'pidof', DIALER).catch(() => '')).trim();
}

/** Telecom's in-call bindings: after the dialer dies it falls back to the system's dialer. */
async function systemDialerTookOver(): Promise<boolean> {
  const telecom = await adb('shell', 'dumpsys', 'telecom');
  return /Emergency ICS Connection \[not proxying, connected\]/.test(telecom);
}

async function crashDialer(): Promise<void> {
  await adb(
    'shell',
    'am',
    'broadcast',
    '-n',
    `${DIALER}/.app.e2e.E2eCommands`,
    '--es',
    'command',
    'crash'
  );
}

describe('a crash during a call', () => {
  e2eTest(
    'ends the process without the crash dialog, the system dialer takes the call over, and the crash is noted',
    CALL_LIMIT_MS,
    async () => {
      const crashesBefore = (await dialerDiagnostics())['crash-during-call'] ?? 0;
      await ringFromTestline(freshNumber());
      await waitFor(
        'the call in the dialer',
        dialerCalls,
        calls => calls.length === 1,
        CALL_TIMEOUT_MS
      );
      const pid = await dialerPid();
      await crashDialer();
      await waitFor('the dialer gone', dialerPid, current => current !== pid, CALL_TIMEOUT_MS);
      const tookOver = await waitFor(
        'the system dialer',
        systemDialerTookOver,
        Boolean,
        CALL_TIMEOUT_MS
      );
      const focus = await adb('shell', 'dumpsys', 'window', 'displays');
      await endTestlineCalls('missed');
      await telecomIdle();
      const crashes = await waitFor(
        'the crash noted',
        dialerDiagnostics,
        kinds => (kinds['crash-during-call'] ?? 0) > crashesBefore,
        CALL_TIMEOUT_MS
      );
      await untilCallsReachTheDialer();

      assert.deepEqual(
        [tookOver, /Application Error|AppErrorDialog/.test(focus), crashes['crash-during-call']],
        [true, false, crashesBefore + 1]
      );
    }
  );
});
