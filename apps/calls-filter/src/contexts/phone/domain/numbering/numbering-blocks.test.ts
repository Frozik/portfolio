import type { INumberingBlock } from './numbering-blocks';
import { blockEntries, codesInScope } from './numbering-blocks';

const BLOCK_986: INumberingBlock = {
  digits: '7986',
  ranges: [
    { prefixes: ['798650', '798651'], operator: 'mts', operatorName: 'МТС', states: [] },
    { prefixes: ['7986888'], operator: null, operatorName: 'EZ Mobile (Спринт)', states: [] },
    {
      prefixes: ['79862', '79001'],
      operator: 't2',
      operatorName: 'Tele2',
      states: ['rostov-oblast'],
    },
  ],
};

describe('a downloaded block of the numbering catalogue', () => {
  it('becomes one row per prefix, each naming its network: the pools', () => {
    expect(blockEntries(BLOCK_986).map(({ prefix, operator }) => [prefix, operator])).toEqual([
      ['798650', 'mts'],
      ['798651', 'mts'],
      ['7986888', null],
      ['79862', 't2'],
    ]);
  });

  it('keeps a network the app has no code for under the name the source gave it', () => {
    expect(blockEntries(BLOCK_986)[2]).toMatchObject({ operatorName: 'EZ Mobile (Спринт)' });
  });

  it('leaves out a prefix that lies outside the block’s code', () => {
    expect(blockEntries(BLOCK_986).some(({ prefix }) => prefix === '79001')).toBe(false);
  });

  it('takes from a source only the codes of the part it answers for', () => {
    expect(codesInScope(['7986', '7495', '7900'], ['79'])).toEqual(['7986', '7900']);
  });
});
