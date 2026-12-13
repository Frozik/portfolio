import { describe, expect, it } from 'vitest';

import { CheatTyping } from './cheat-typing';

function typeAll(typing: CheatTyping, letters: string, gapMs = 300, startMs = 0) {
  return [...letters].map((letter, index) => typing.type(letter, startMs + index * gapMs));
}

describe('typing a cheat code', () => {
  it('answers the code on its last letter when the letters come in a row', () => {
    const results = typeAll(new CheatTyping(), 'iddqd');
    expect(results.map(result => result.code)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
      'iddqd',
    ]);
  });

  it('swallows the letters of a code after its first one so they do not act as game keys', () => {
    const results = typeAll(new CheatTyping(), 'idkfa');
    expect(results.map(result => result.swallowed)).toEqual([false, true, true, true, true]);
    expect(results.at(-1)?.code).toBe('idkfa');
  });

  it('starts over when a letter comes more than two seconds after the previous one', () => {
    const typing = new CheatTyping();
    typeAll(typing, 'idd');
    expect(typing.type('q', 600 + 2100).code).toBeUndefined();
    expect(typing.type('d', 2800).code).toBeUndefined();
  });

  it('lets ordinary game keys through and finds a code typed after them', () => {
    const results = typeAll(new CheatTyping(), 'wadiidkfa');
    expect(results.slice(0, 3).every(result => !result.swallowed)).toBe(true);
    expect(results.at(-1)?.code).toBe('idkfa');
  });
});
