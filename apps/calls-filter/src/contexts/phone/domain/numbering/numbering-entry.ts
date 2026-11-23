import type {
  TNumberingCountry,
  TNumberingOperator,
  TNumberingService,
  TNumberingState,
} from './gen/numbering-codes';

/**
 * One row of the numbering catalogue: the numbers starting with `prefix` (country code included)
 * and what is known of them. A number reads every row whose prefix it starts with, each longer
 * prefix refining what the shorter said.
 */
export interface INumberingEntry {
  readonly prefix: string;
  readonly country: TNumberingCountry | null;
  readonly operator: TNumberingOperator | null;
  /** The network as a source writes it, when the app has no code for it. */
  readonly operatorName: string | null;
  readonly states: readonly TNumberingState[];
  readonly service: TNumberingService | null;
}
