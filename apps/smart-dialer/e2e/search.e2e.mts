import { describe } from 'node:test';

import { adb, waitFor } from '@frozik/tooling/src/android-e2e/device.ts';
import { defineE2eTest } from '@frozik/tooling/src/android-e2e/e2e-test.ts';

import {
  CALL_TIMEOUT_MS,
  addContact,
  freshNumber,
  removeContact,
  taggedOnScreen,
} from './support/phone.mts';

const SEARCH_LIMIT_MS = 60_000;

const e2eTest = defineE2eTest(async () => {
  await adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
  await adb('shell', 'wm', 'dismiss-keyguard');
});

describe('finding a contact', () => {
  e2eTest(
    'the keys spelling a word of a name show that contact over the keypad',
    SEARCH_LIMIT_MS,
    async () => {
      const contact = await addContact('Zebedeus Kwak', freshNumber());
      try {
        await adb('shell', 'am', 'start', '-a', 'android.intent.action.DIAL', '-d', 'tel:5925');
        await waitFor(
          'the contact over the keys',
          () => taggedOnScreen('contact.row'),
          rows => rows === 1,
          CALL_TIMEOUT_MS
        );
      } finally {
        await removeContact(contact);
      }
    }
  );
});
