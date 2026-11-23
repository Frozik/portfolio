import type { TNumberingOperator, TNumberingState } from './gen/numbering-codes';
import type { INumberingEntry } from './numbering-entry';

/** Numbers a source gives to one network in one region: the prefixes, country code included. */
interface INumberingRange {
  readonly prefixes: readonly string[];
  readonly operator: TNumberingOperator | null;
  /** The network as the source writes it: what is shown for a network the app has no code for. */
  readonly operatorName: string;
  readonly states: readonly TNumberingState[];
}

/** Everything a source says under one code, `7986` for +7 986: it replaces what was there. */
export interface INumberingBlock {
  readonly digits: string;
  readonly ranges: readonly INumberingRange[];
}

/**
 * The catalogue's rows of a block, each prefix its own row: the source's ranges are the pools.
 * A prefix outside the block's code is no part of it and is left out.
 */
export function blockEntries(block: INumberingBlock): readonly INumberingEntry[] {
  return block.ranges.flatMap(range =>
    range.prefixes
      .filter(prefix => prefix.startsWith(block.digits))
      .map(prefix => ({
        prefix,
        country: null,
        operator: range.operator,
        operatorName: range.operator === null ? range.operatorName : null,
        states: range.states,
        service: null,
      }))
  );
}

/** The codes a source lists that lie in the part of the catalogue it answers for. */
export function codesInScope(
  codes: readonly string[],
  scope: readonly string[]
): readonly string[] {
  return codes.filter(code => scope.some(part => code.startsWith(part)));
}
