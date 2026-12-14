import assert from 'node:assert/strict';
import { randomInt } from 'node:crypto';

import { adb, waitFor } from '@frozik/tooling/src/android-e2e/device.ts';

const DIALER = 'io.github.frozik.smartdialer';
const TESTLINE = 'io.github.frozik.smartdialer.testline';
/** A call reaches the in-call service within a second; a loaded CI emulator takes several. */
export const CALL_TIMEOUT_MS = 20_000;
const LOCAL_DIGITS = 10_000_000;

export interface ITrackedCall {
  readonly id: string;
  readonly phase:
    | 'Deciding'
    | 'Delayed'
    | 'Ringing'
    | 'Silent'
    | 'Rejecting'
    | 'AwaitingSim'
    | 'Dialing'
    | 'Active'
    | 'Held'
    | 'Disconnecting'
    | 'Disconnected'
    | 'Ended';
  readonly numberShown: boolean;
  readonly conference: 'NONE' | 'HOST' | 'MEMBER';
}

/** A number no other test has called. */
export function freshNumber(): string {
  return `+3185${String(randomInt(LOCAL_DIGITS)).padStart(7, '0')}`;
}

/** The JSON a receiver put in its broadcast's result data. */
export function resultData<T>(output: string): T {
  const data = /data="(.*)"\s*$/m.exec(output)?.[1];
  assert.ok(data !== undefined, `no result data: ${output}`);
  return JSON.parse(data) as T;
}

export async function dialerCalls(): Promise<readonly ITrackedCall[]> {
  const output = await adb(
    'shell',
    'am',
    'broadcast',
    '-n',
    `${DIALER}/.app.e2e.E2eCommands`,
    '--es',
    'command',
    'calls'
  );
  return resultData<{ readonly calls: readonly ITrackedCall[] }>(output).calls;
}

/** An incoming call on the test line, with what the network would send about the caller. */
export async function ringFromTestline(
  number: string,
  options: {
    readonly name?: string;
    readonly nameAfterMs?: number;
    readonly emergencyCallback?: boolean;
  } = {}
): Promise<void> {
  const extras = ['--es', 'number', number];
  if (options.emergencyCallback === true) {
    extras.push('--ez', 'emergency_callback', 'true');
  }
  if (options.name !== undefined) {
    extras.push('--es', 'name', `'${options.name}'`);
  }
  if (options.nameAfterMs !== undefined) {
    extras.push('--el', 'name_after_ms', String(options.nameAfterMs));
  }
  await adb(
    'shell',
    'am',
    'broadcast',
    '-n',
    `${TESTLINE}/.TestlineCommands`,
    '-a',
    `${TESTLINE}.RING`,
    ...extras
  );
}

export async function endTestlineCalls(cause: 'missed' | 'remote' = 'missed'): Promise<void> {
  await adb(
    'shell',
    'am',
    'broadcast',
    '-n',
    `${TESTLINE}/.TestlineCommands`,
    '-a',
    `${TESTLINE}.END`,
    '--es',
    'cause',
    cause
  );
}

export async function noCalls(): Promise<void> {
  await waitFor('no call in the dialer', dialerCalls, calls => calls.length === 0, CALL_TIMEOUT_MS);
}

async function dialerUid(): Promise<string> {
  const listed = await adb('shell', 'cmd', 'package', 'list', 'packages', '-U', DIALER);
  const uid = new RegExp(`package:${DIALER.replaceAll('.', '\\.')} uid:(\\d+)`).exec(listed)?.[1];
  assert.ok(uid !== undefined, `the dialer is not installed: ${listed}`);
  return uid;
}

/** The dialer's own players with the ringtone's usage that are playing, unmuted, right now, as `dumpsys audio` lists them. */
export async function dialerRingtonePlayers(): Promise<readonly string[]> {
  const uid = await dialerUid();
  const audio = await adb('shell', 'dumpsys', 'audio');
  return audio
    .split('\n')
    .filter(
      line =>
        line.includes('AudioPlaybackConfiguration') &&
        line.includes(`u/pid:${uid}/`) &&
        line.includes('state:started') &&
        line.includes('usage=USAGE_NOTIFICATION_RINGTONE') &&
        line.includes('mutedState:none')
    )
    .map(line => line.trim());
}

export async function dialerRingtonesPlaying(): Promise<number> {
  return (await dialerRingtonePlayers()).length;
}

/** Whether the dialer holds the wakelock it keeps while a call waits for the filter. */
export async function dialerHoldsCallWakeLock(): Promise<boolean> {
  const power = await adb('shell', 'dumpsys', 'power');
  const held = power.split(/^Wake Locks: size=\d+$/m)[1]?.split(/\n\s*\n/)[0] ?? '';
  return held.includes("'sd:delayed'");
}

/** Test builds only: hold callers whose number is shown for their name this long; 0 — not at all. */
export async function holdForName(ms: number): Promise<void> {
  const output = await adb(
    'shell',
    'am',
    'broadcast',
    '-n',
    `${DIALER}/.app.e2e.E2eCommands`,
    '--es',
    'command',
    'hold-name',
    '--el',
    'ms',
    String(ms)
  );
  assert.equal(resultData<{ readonly heldMs: number }>(output).heldMs, ms);
}

const RINGER_MODES = { NORMAL: 2, VIBRATE: 1 } as const;

/** Switches the ringer as the volume panel does, through the dialer's command channel. */
export async function setRingerMode(mode: keyof typeof RINGER_MODES): Promise<void> {
  const output = await adb(
    'shell',
    'am',
    'broadcast',
    '-n',
    `${DIALER}/.app.e2e.E2eCommands`,
    '--es',
    'command',
    'ringer-mode',
    '--es',
    'mode',
    mode
  );
  assert.equal(resultData<{ readonly ringerMode: number }>(output).ringerMode, RINGER_MODES[mode]);
}

export interface ICallNotice {
  readonly channel: string;
  readonly fullScreen: boolean;
  readonly insistent: boolean;
}

/** The dialer's call notification as the system holds it, or null when there is none. */
export async function dialerCallNotice(): Promise<ICallNotice | null> {
  const dump = await adb('shell', 'dumpsys', 'notification', '--noredact');
  const record = dump
    .split('NotificationRecord(')
    .slice(1)
    .find(
      block =>
        block.startsWith(`0x`) && block.includes(`pkg=${DIALER} `) && block.includes(' id=1 ')
    );
  if (record === undefined) {
    return null;
  }
  const channel = /channel=(\S+)/.exec(record)?.[1];
  assert.ok(channel !== undefined, `no channel in ${record}`);
  const flags = /flags=(\S+)/.exec(record)?.[1] ?? '';
  return {
    channel,
    fullScreen: record.includes('fullscreenIntent=PendingIntent'),
    insistent: flags.split('|').includes('INSISTENT'),
  };
}

const ZEN_MODES = { off: '0', priority: '1', alarms: '3' } as const;

/** Sets Do Not Disturb and waits until the system runs in it: Telecom reads the mode on its own time. */
export async function setDoNotDisturb(mode: keyof typeof ZEN_MODES): Promise<void> {
  await adb('shell', 'cmd', 'notification', 'set_dnd', mode);
  await waitFor(
    `Do Not Disturb ${mode}`,
    async () => (await adb('shell', 'settings', 'get', 'global', 'zen_mode')).trim(),
    zen => zen === ZEN_MODES[mode],
    CALL_TIMEOUT_MS
  );
}

/** How many diagnostics events of each kind the dialer holds. */
export async function dialerDiagnostics(): Promise<Readonly<Record<string, number>>> {
  const output = await adb(
    'shell',
    'am',
    'broadcast',
    '-n',
    `${DIALER}/.app.diagnostics.DiagnosticsCommands`,
    '-a',
    `${DIALER}.diagnostics.STATUS`
  );
  return resultData<Readonly<Record<string, number>>>(output);
}

/** Telecom holds no in-call service bound: the last call is over for the system, not only for the dialer. */
export async function telecomIdle(): Promise<void> {
  await waitFor(
    'Telecom idle',
    async () => {
      const telecom = await adb('shell', 'dumpsys', 'telecom');
      return /ServiceConnections \(InCalls bound\):\s*\n\s*CarModeTracker/.test(telecom);
    },
    Boolean,
    CALL_TIMEOUT_MS
  );
}

export interface ILedgerRow {
  readonly creationTimeMs: number;
  readonly number: string | null;
  readonly verdict: string;
  readonly firstStage: string;
  readonly nameWaitMs?: number;
  readonly ringMs?: number;
  readonly end: string;
  readonly handedOff: boolean;
  readonly bypass?: string;
  readonly groupId?: string;
}

/** The filter's latest journal rows, newest first (test builds only). */
export async function dialerLedger(): Promise<readonly ILedgerRow[]> {
  const output = await adb(
    'shell',
    'am',
    'broadcast',
    '-n',
    `${DIALER}/.app.e2e.E2eCommands`,
    '--es',
    'command',
    'ledger'
  );
  return resultData<{ readonly rows: readonly ILedgerRow[] }>(output).rows;
}

/** Test builds only: answers the call that rings, as the user would. */
export async function answerRingingCall(): Promise<void> {
  const output = await adb(
    'shell',
    'am',
    'broadcast',
    '-n',
    `${DIALER}/.app.e2e.E2eCommands`,
    '--es',
    'command',
    'answer'
  );
  assert.ok(
    resultData<{ readonly answered?: string }>(output).answered,
    `no ringing call: ${output}`
  );
}

/** Whether the dialer's call screen is the activity in front. */
export async function callScreenInFront(): Promise<boolean> {
  const activities = await adb('shell', 'dumpsys', 'activity', 'activities');
  const resumed = activities.split('\n').find(line => line.includes('topResumedActivity'));
  return resumed?.includes(`${DIALER}/.feature.call.presentation.InCallActivity`) ?? false;
}

/** Whether a call screen lives at all, in front or behind. */
export async function callScreenAlive(): Promise<boolean> {
  const activities = await adb('shell', 'dumpsys', 'activity', 'activities');
  return activities.includes('feature.call.presentation.InCallActivity');
}

/** Dials through the dialpad's own model, as its «Call» key does. */
export async function dialFromKeypad(number: string): Promise<void> {
  await adb(
    'shell',
    'am',
    'broadcast',
    '-n',
    `${DIALER}/.app.e2e.E2eCommands`,
    '--es',
    'command',
    'dial',
    '--es',
    'number',
    number
  );
}

/** Hangs up every call the dialer holds, as the red button does. */
export async function hangUpAll(): Promise<void> {
  await adb(
    'shell',
    'am',
    'broadcast',
    '-n',
    `${DIALER}/.app.e2e.E2eCommands`,
    '--es',
    'command',
    'hang-up'
  );
}

/**
 * Wakes the screen and dismisses the swipe keyguard, again until it is gone: dismissed while the
 * screen is still waking, it stays.
 */
export async function screenUnlocked(): Promise<void> {
  await waitFor(
    'the keyguard gone',
    async () => {
      await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
      await adb('shell', 'wm', 'dismiss-keyguard');
      return !(await adb('shell', 'dumpsys', 'window')).includes('isKeyguardShowing=true');
    },
    Boolean,
    CALL_TIMEOUT_MS
  );
}

/** Whether the dialer's main screen is the activity in front. */
export async function dialerInFront(): Promise<boolean> {
  const activities = await adb('shell', 'dumpsys', 'activity', 'activities');
  const resumed = activities.split('\n').find(line => line.includes('topResumedActivity'));
  return resumed?.includes(`${DIALER}/.app.MainActivity`) ?? false;
}

export interface ILogRow {
  readonly number: string | null;
  readonly kind: 'INCOMING' | 'OUTGOING' | 'MISSED' | 'REJECTED' | 'BLOCKED' | 'VOICEMAIL';
  readonly count: number;
  readonly blocked: boolean;
  readonly filterGroup?: string;
}

/** The call log as Home folds it, newest first. */
export async function dialerLog(): Promise<readonly ILogRow[]> {
  const output = await adb(
    'shell',
    'am',
    'broadcast',
    '-n',
    `${DIALER}/.app.e2e.E2eCommands`,
    '--es',
    'command',
    'log'
  );
  return resultData<{ readonly rows: readonly ILogRow[] }>(output).rows;
}

const UI_DUMP = '/sdcard/sd-e2e-ui.xml';

/**
 * The view tree of the screen in front, or nothing while uiautomator finds no settled window to
 * dump (a window coming or going): it then writes no file, and a wait simply looks again.
 */
async function viewTree(): Promise<string> {
  return adb(
    'shell',
    `rm -f ${UI_DUMP}; uiautomator dump ${UI_DUMP} >/dev/null; cat ${UI_DUMP} 2>/dev/null || true`
  );
}

/** How many elements with this test tag the screen in front shows, from the view tree (never their text). */
export async function taggedOnScreen(tag: string): Promise<number> {
  const tree = await viewTree();
  return tree.split(`resource-id="${tag}"`).length - 1;
}

/** Whether the first element with this test tag is checked, as a chosen radio row is. */
export async function taggedChecked(tag: string): Promise<boolean> {
  const tree = await viewTree();
  const node = tree.split('<node ').find(part => part.includes(`resource-id="${tag}"`));
  return node?.includes('checked="true"') ?? false;
}

/** Taps the middle of the element with this resource id (a test tag, or a system dialog's button id), never by its text. */
export async function tapTagged(tag: string): Promise<void> {
  await touchTagged(tag, false);
}

/** Holds a finger on the element with this resource id, as a long press does. */
export async function longPressTagged(tag: string): Promise<void> {
  await touchTagged(tag, true);
}

/** Long enough for a long press anywhere, short of a drag. */
const LONG_PRESS_MS = 900;

async function touchTagged(tag: string, long: boolean): Promise<void> {
  const bounds = await waitFor(
    `«${tag}» on screen`,
    async () => {
      const tree = await viewTree();
      const node = tree.split('<node ').find(part => part.includes(`resource-id="${tag}"`));
      return /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/u.exec(node ?? '');
    },
    found => found !== null,
    CALL_TIMEOUT_MS
  );
  if (bounds === null) {
    throw new Error(`«${tag}» vanished`);
  }
  const [left, top, right, bottom] = bounds.slice(1).map(Number);
  const x = String(Math.round((left + right) / 2));
  const y = String(Math.round((top + bottom) / 2));
  await (long
    ? adb('shell', 'input', 'swipe', x, y, x, y, String(LONG_PRESS_MS))
    : adb('shell', 'input', 'tap', x, y));
}

/** Whether the dialer holds the dialer role. */
export async function dialerHoldsRole(): Promise<boolean> {
  return (
    await adb('shell', 'cmd', 'role', 'get-role-holders', 'android.app.role.DIALER')
  ).includes(DIALER);
}

/** Whether the dialer's own missed-call notification is posted. */
export async function dialerMissedNotice(): Promise<boolean> {
  const dump = await adb('shell', 'dumpsys', 'notification', '--noredact');
  return dump
    .split('NotificationRecord(')
    .slice(1)
    .some(
      block =>
        block.includes(`pkg=${DIALER} `) &&
        block.includes(' id=2 ') &&
        block.includes('channel=missed_v1')
    );
}

/** A contact of the test's own, through the contacts provider as an app would add it; answers its raw contact's id. */
export async function addContact(
  name: string,
  number: string,
  ...more: readonly string[]
): Promise<string> {
  await adb(
    'shell',
    'content',
    'insert',
    '--uri',
    'content://com.android.contacts/raw_contacts',
    '--bind',
    'account_type:n:',
    '--bind',
    'account_name:n:'
  );
  const rows = await adb(
    'shell',
    'content',
    'query',
    '--uri',
    'content://com.android.contacts/raw_contacts',
    '--projection',
    '_id'
  );
  const id = [...rows.matchAll(/_id=(\d+)/gu)]
    .map(match => Number(match[1]))
    .reduce((top, next) => Math.max(top, next), 0);
  const data = 'content://com.android.contacts/data';
  await adb(
    'shell',
    'content',
    'insert',
    '--uri',
    data,
    '--bind',
    `raw_contact_id:i:${id}`,
    '--bind',
    'mimetype:s:vnd.android.cursor.item/name',
    '--bind',
    `data1:s:'${name}'`
  );
  await adb(
    'shell',
    'content',
    'insert',
    '--uri',
    data,
    '--bind',
    `raw_contact_id:i:${id}`,
    '--bind',
    'mimetype:s:vnd.android.cursor.item/phone_v2',
    '--bind',
    `data1:s:${number}`,
    '--bind',
    'data2:i:2'
  );
  for (const other of more) {
    await adb(
      'shell',
      'content',
      'insert',
      '--uri',
      data,
      '--bind',
      `raw_contact_id:i:${id}`,
      '--bind',
      'mimetype:s:vnd.android.cursor.item/phone_v2',
      '--bind',
      `data1:s:${other}`,
      '--bind',
      'data2:i:3'
    );
  }
  return String(id);
}

/** Whether the contact of this raw contact carries the star, as the phone book keeps it. */
export async function contactStarred(rawId: string): Promise<boolean> {
  const rows = await adb(
    'shell',
    'content',
    'query',
    '--uri',
    'content://com.android.contacts/raw_contacts',
    '--projection',
    'starred',
    '--where',
    `"_id=${rawId}"`
  );
  return rows.includes('starred=1');
}

export async function removeContact(id: string): Promise<void> {
  await adb(
    'shell',
    'content',
    'delete',
    '--uri',
    'content://com.android.contacts/raw_contacts',
    '--where',
    `"_id=${id}"`
  );
}

/** Merges the call talked on with the one it can join, as «Merge» on the call screen does. */
export async function mergeCalls(): Promise<void> {
  await adb(
    'shell',
    'am',
    'broadcast',
    '-n',
    `${DIALER}/.app.e2e.E2eCommands`,
    '--es',
    'command',
    'merge'
  );
}

/** Whether the phone's own dialer — the one that draws emergency calls — is the activity in front. */
export async function systemDialerInFront(): Promise<boolean> {
  const dialer = (await adb('shell', 'telecom', 'get-system-dialer')).trim();
  const activities = await adb('shell', 'dumpsys', 'activity', 'activities');
  const resumed = activities.split('\n').find(line => line.includes('topResumedActivity'));
  return resumed?.includes(`${dialer}/`) ?? false;
}

export interface IEmergencyMark {
  readonly atWallMs: number;
  readonly source: 'DIALER' | 'ELSEWHERE';
}

/** The last emergency call the dialer marked (test builds only). */
export async function emergencyMark(): Promise<IEmergencyMark | null> {
  const output = await adb(
    'shell',
    'am',
    'broadcast',
    '-n',
    `${DIALER}/.app.e2e.E2eCommands`,
    '--es',
    'command',
    'emergency-mark'
  );
  return resultData<{ readonly mark?: IEmergencyMark }>(output).mark ?? null;
}

async function telecomCallsLive(): Promise<boolean> {
  const telecom = await adb('shell', 'dumpsys', 'telecom');
  const calls = /^ {2}mCalls:[^\n]*\n([\s\S]*?)^ {2}mCallAudioManager/m.exec(telecom)?.[1] ?? '';
  return calls.includes('Call id');
}

/** The red button of the phone's own dialer: on its emergency call screen, and on its ordinary one. */
const SYSTEM_END_CALL = ['com.google.android.dialer:id/incall_end_call', 'end_call_fab_test_tag'];

/** Taps the first element with one of these resource ids the screen in front shows; nothing if none. */
async function tapIfShown(ids: readonly string[]): Promise<void> {
  const tree = await viewTree();
  const node = tree
    .split('<node ')
    .find(part => ids.some(id => part.includes(`resource-id="${id}"`)));
  const bounds = /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/u.exec(node ?? '');
  if (bounds === null) {
    return;
  }
  const [left, top, right, bottom] = bounds.slice(1).map(Number);
  await adb(
    'shell',
    'input',
    'tap',
    String(Math.round((left + right) / 2)),
    String(Math.round((top + bottom) / 2))
  );
}

/**
 * Hangs up whatever call Telecom holds, the ones another dialer draws included. Telecom ends no
 * emergency call through its API, the end-call key included: only the phone's own dialer's red
 * button does, so its call screen is brought up and the button pressed.
 */
export async function endEveryCall(): Promise<void> {
  await waitFor(
    'every call ended',
    async () => {
      const live = await telecomCallsLive();
      if (live) {
        await adb('shell', 'input', 'keyevent', 'KEYCODE_ENDCALL');
        await adb(
          'shell',
          'am',
          'broadcast',
          '-n',
          `${DIALER}/.app.e2e.E2eCommands`,
          '--es',
          'command',
          'show-call-screen'
        );
        await tapIfShown(SYSTEM_END_CALL);
      }
      return live;
    },
    live => !live,
    CALL_TIMEOUT_MS
  );
}

/** Telecom gave the call in hand to the phone's own dialer, as it does every emergency call, and not to the dialer. */
export async function systemDialerDrawsCall(): Promise<boolean> {
  const telecom = await adb('shell', 'dumpsys', 'telecom');
  const calls = /^ {2}mCalls:[^\n]*\n([\s\S]*?)^ {2}mCallAudioManager/m.exec(telecom)?.[1] ?? '';
  return calls.includes('Call id') && telecom.includes('Emergency ICS Connection [not proxying');
}
