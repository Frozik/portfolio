import assert from 'node:assert/strict';
import { describe } from 'node:test';

import { adb, waitFor } from '@frozik/tooling/src/android-e2e/device.ts';
import { defineE2eTest } from '@frozik/tooling/src/android-e2e/e2e-test.ts';

import {
  CALL_TIMEOUT_MS,
  addContact,
  contactStarred,
  dialerCalls,
  endTestlineCalls,
  hangUpAll,
  noCalls,
  removeContact,
  taggedOnScreen,
  taggedChecked,
  tapTagged,
} from './support/phone.mts';

const DIALER = 'io.github.frozik.smartdialer';
const CONTACTS_LIMIT_MS = 90_000;

const e2eTest = defineE2eTest(async () => {
  await endTestlineCalls();
  await noCalls();
  await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
  await adb('shell', 'wm', 'dismiss-keyguard');
  await adb('shell', 'am', 'force-stop', DIALER);
  await adb('shell', 'am', 'start', '-W', '-n', `${DIALER}/.LauncherPixel`);
});

/** The contact's card, reached as the user does: the search, the name, the avatar. */
async function openCardBySearch(query: string): Promise<void> {
  await tapTagged('search.bar');
  await waitFor('the search field', () => taggedOnScreen('search.field'), Boolean, CALL_TIMEOUT_MS);
  await adb('shell', 'input', 'text', query);
  await tapTagged('contact.avatar');
  await waitFor('the contact card', () => taggedOnScreen('contact.card'), Boolean, CALL_TIMEOUT_MS);
}

describe('contacts', () => {
  e2eTest(
    'the card found by search stars the contact in the phone book, and unstars it again',
    CONTACTS_LIMIT_MS,
    async () => {
      const contact = await addContact('Quirinus Stervlek', '0612345671');
      try {
        await openCardBySearch('Quirinus');
        await tapTagged('contact.star');
        await waitFor(
          'the star in the phone book',
          () => contactStarred(contact),
          Boolean,
          CALL_TIMEOUT_MS
        );
        await tapTagged('contact.star');
        await waitFor(
          'the star gone',
          () => contactStarred(contact),
          starred => !starred,
          CALL_TIMEOUT_MS
        );
      } finally {
        await removeContact(contact);
      }
    }
  );

  e2eTest(
    '«Call» on a card with two numbers asks which, and calls the one chosen',
    CONTACTS_LIMIT_MS,
    async () => {
      const contact = await addContact('Quintijn Tweenummer', '0612345672', '0612345673');
      try {
        await openCardBySearch('Quintijn');
        await tapTagged('contact.pill.call');
        await waitFor(
          'the question which number',
          () => taggedOnScreen('number-choice.option'),
          options => options === 2,
          CALL_TIMEOUT_MS
        );
        await tapTagged('number-choice.option');
        await waitFor(
          'the number chosen',
          () => taggedChecked('number-choice.option'),
          Boolean,
          CALL_TIMEOUT_MS
        );
        await tapTagged('number-choice.once');
        const calls = await waitFor(
          'the call placed',
          dialerCalls,
          placed => placed.length > 0,
          CALL_TIMEOUT_MS
        );
        assert.equal(calls.length, 1);
      } finally {
        await hangUpAll();
        await noCalls();
        await removeContact(contact);
      }
    }
  );

  e2eTest(
    'a favourite becomes a shortcut under the launcher icon, which opens its card',
    CONTACTS_LIMIT_MS,
    async () => {
      const contact = await addContact('Quirijn Snelkoppeling', '0612345674');
      try {
        await adb(
          'shell',
          'content',
          'update',
          '--uri',
          'content://com.android.contacts/raw_contacts',
          '--bind',
          'starred:i:1',
          '--where',
          `"_id=${contact}"`
        );
        await waitFor(
          'the shortcut',
          shortcuts,
          list => list.includes('favourite-'),
          CALL_TIMEOUT_MS
        );
        const lookup = /lookup_uri=([^ ,}]+)/u.exec(await shortcuts())?.[1];
        assert.ok(lookup !== undefined);
        await adb(
          'shell',
          'am',
          'start',
          '-a',
          'io.github.frozik.smartdialer.action.OPEN_CONTACT',
          '-p',
          DIALER,
          '--es',
          'lookup_uri',
          lookup
        );
        await waitFor(
          'the contact card',
          () => taggedOnScreen('contact.card'),
          Boolean,
          CALL_TIMEOUT_MS
        );
      } finally {
        await removeContact(contact);
      }
    }
  );

  e2eTest(
    'a messenger action on the contact is offered on the card, and opens that app',
    CONTACTS_LIMIT_MS,
    async () => {
      const contact = await addContact('Quinten Berichten', '0612345678');
      try {
        await adb(
          'shell',
          'content',
          'insert',
          '--uri',
          'content://com.android.contacts/data',
          '--bind',
          `raw_contact_id:i:${contact}`,
          '--bind',
          'mimetype:s:vnd.android.cursor.item/vnd.io.github.frozik.testline.message',
          '--bind',
          "data3:s:'Message on Testline'"
        );
        await openCardBySearch('Quinten');
        await tapTagged('contact.app');
        await waitFor('the messenger in front', testlineMessageInFront, Boolean, CALL_TIMEOUT_MS);
      } finally {
        await removeContact(contact);
      }
    }
  );
});

async function testlineMessageInFront(): Promise<boolean> {
  const activities = await adb('shell', 'dumpsys', 'activity', 'activities');
  return activities
    .split('\n')
    .some(line => line.includes('topResumedActivity') && line.includes('TestlineMessageActivity'));
}

/** The dialer's dynamic shortcuts, as the shortcut service dumps them. */
async function shortcuts(): Promise<string> {
  const dump = await adb('shell', 'dumpsys', 'shortcut');
  const start = dump.indexOf(`Package: ${DIALER}`);
  return start < 0 ? '' : dump.slice(start, dump.indexOf('Package:', start + 1));
}
