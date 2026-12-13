import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { decide, summarize } from './summarize.mts';

function stranger(call: string, nameAtMs: number | null, addedAtMs = 300) {
  const added = {
    kind: 'event',
    call,
    event: 'added',
    t: addedAtMs,
    dir: 'in',
    'num.pres': 1,
    cdn: 'absent',
    contact: 'absent',
    mccmnc: '25001',
  };
  const name =
    nameAtMs === null
      ? []
      : [{ kind: 'event', call, event: 'details', t: nameAtMs, cdn: 'present' }];
  const ended = { kind: 'event', call, event: 'state', t: 9_000, state: 'DISCONNECTED' };
  return [added, ...name, ended];
}

describe('the name probe summary', () => {
  test('counts a stranger with a name that came while ringing, and its delay', () => {
    const summary = summarize([
      ...stranger('a', 600),
      ...stranger('b', null),
      ...stranger('c', 1_400),
    ]);
    assert.equal(summary.strangers, 3);
    assert.equal(summary.withName, 2);
    assert.equal(summary.nameDelayMs.max, 1_400);
  });

  test('a name already there when the probe saw the call counts as arriving at once', () => {
    const lines = stranger('a', null).map(line =>
      line.event === 'added' ? { ...line, cdn: 'present' } : line
    );
    assert.equal(summarize(lines).withNameAtOnce, 1);
  });

  test('a name after the ringing ended does not count: no filter could have used it', () => {
    assert.equal(summarize(stranger('a', 12_000)).withName, 0);
  });

  test('contacts, hidden numbers and outgoing calls are no strangers', () => {
    const contact = stranger('a', 500).map(line =>
      line.event === 'added' ? { ...line, contact: 'present' } : line
    );
    const hidden = stranger('b', 500).map(line =>
      line.event === 'added' ? { ...line, 'num.pres': 2 } : line
    );
    const outgoing = stranger('c', 500).map(line =>
      line.event === 'added' ? { ...line, dir: 'out' } : line
    );
    assert.equal(summarize([...contact, ...hidden, ...outgoing]).strangers, 0);
  });

  test('a name the call log has but the call never showed is counted apart', () => {
    const lines = [
      ...stranger('a', null),
      { kind: 'event', call: 'a', event: 'row', found: true, cnip_name: 'present' },
    ];
    assert.equal(summarize(lines).inLogButNeverLive, 1);
  });

  test('the decision follows the table: too few, a 2 s or 3 s budget, or a rethink', () => {
    assert.deepEqual(decide(12, 10, 500), { kind: 'measure-longer', strangers: 12 });
    assert.deepEqual(decide(40, 20, 1_800), { kind: 'budget', budgetMs: 2_000 });
    assert.deepEqual(decide(40, 20, 2_600), { kind: 'budget', budgetMs: 3_000 });
    assert.deepEqual(decide(40, 20, 3_400), { kind: 'rethink-scope' });
    assert.deepEqual(decide(40, 8, 500), { kind: 'rethink-scope' });
  });
});
