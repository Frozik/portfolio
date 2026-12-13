import assert from 'node:assert/strict';
import { describe } from 'node:test';

import { adb, waitFor } from '@frozik/tooling/src/android-e2e/device.ts';
import { defineE2eTest } from '@frozik/tooling/src/android-e2e/e2e-test.ts';

import { freshNumber, resultData } from './support/phone.mts';

const PROBE = 'io.github.frozik.smartdialer.probe';
/** Binding a cold probe and writing the call-log row each take seconds on a loaded emulator; a hang runs past this. */
const PROBE_LIMIT_MS = 90_000;
const EVENT_TIMEOUT_MS = 30_000;

interface IProbeStatus {
  readonly files: number;
  readonly headers: number;
  readonly added: number;
  readonly rows: number;
}

async function status(): Promise<IProbeStatus> {
  const output = await adb(
    'shell',
    'am',
    'broadcast',
    '-n',
    `${PROBE}/.infrastructure.ProbeCommands`,
    '-a',
    `${PROBE}.STATUS`
  );
  return resultData<IProbeStatus>(output);
}

async function lineIdle(): Promise<boolean> {
  return /mCallState=0/.test(await adb('shell', 'dumpsys', 'telephony.registry'));
}

/**
 * Telecom binds the probe only while its MANAGE_ONGOING_CALLS app-op is allowed, and a reboot under
 * a PIN (the direct-boot suite) puts it back to default: allowed here again, as the runner script
 * allows it once.
 */
async function allowOngoingCalls(): Promise<void> {
  await adb('shell', 'appops', 'set', PROBE, 'MANAGE_ONGOING_CALLS', 'allow');
}

const e2eTest = defineE2eTest(async () => {
  await allowOngoingCalls();
  await waitFor('an idle line', lineIdle, idle => idle, EVENT_TIMEOUT_MS);
});

describe('the name probe', () => {
  e2eTest(
    'Telecom binds it to an incoming call, and it writes the header, the call and the call-log row',
    PROBE_LIMIT_MS,
    async () => {
      const before = await status();
      const number = freshNumber();
      await adb('emu', 'gsm', 'call', number);
      const added = await waitFor(
        'the call in the journal',
        status,
        now => now.added > before.added,
        EVENT_TIMEOUT_MS
      );
      const telecom = await adb('shell', 'dumpsys', 'telecom');
      await adb('emu', 'gsm', 'cancel', number);
      const ended = await waitFor(
        'the call-log row',
        status,
        now => now.rows > before.rows,
        EVENT_TIMEOUT_MS
      );

      assert.ok(telecom.includes(`${PROBE}/${PROBE}.infrastructure.NameProbeService`));
      assert.ok(!telecom.includes('Skipping binding'));
      assert.ok(added.headers >= 1);
      assert.equal(ended.added, before.added + 1);
    }
  );
});
