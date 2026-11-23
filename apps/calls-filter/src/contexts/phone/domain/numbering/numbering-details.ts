import { isNil } from 'lodash-es';

import type {
  TNumberingCountry,
  TNumberingOperator,
  TNumberingService,
  TNumberingState,
} from './gen/numbering-codes';
import type { INumberingEntry } from './numbering-entry';

export type TNumberingStateCode = TNumberingState;

/** What a number says about itself: where it is from and whose network, as far as the catalogue knows. */
export interface INumberingDetails {
  readonly country: TNumberingCountry | null;
  /** The regions its range covers; a range spanning many is no answer to «where from». */
  readonly states: readonly TNumberingStateCode[];
  readonly operator: TNumberingOperator | null;
  /** The network as a downloaded source wrote it, when the app has no code for it. */
  readonly operatorName: string | null;
  /**
   * The digits of the range that names the operator, the number's pool: `7986` for +7 986…;
   * `null` when no range names one.
   */
  readonly operatorPool: string | null;
  readonly service: TNumberingService | null;
}

const NOTHING_KNOWN: INumberingDetails = {
  country: null,
  states: [],
  operator: null,
  operatorName: null,
  operatorPool: null,
  service: null,
};

/** The details along a number's rows, shortest first, each longer one refining what came before. */
export function numberingDetailsOf(path: readonly INumberingEntry[]): INumberingDetails | null {
  if (path.length === 0) {
    return null;
  }
  return path.reduce<INumberingDetails>((known, entry) => {
    const namesOperator = !isNil(entry.operator) || !isNil(entry.operatorName);
    return {
      country: entry.country ?? known.country,
      states: entry.states.length > 0 ? entry.states : known.states,
      operator: namesOperator ? entry.operator : known.operator,
      operatorName: namesOperator ? entry.operatorName : known.operatorName,
      operatorPool: namesOperator ? entry.prefix : known.operatorPool,
      service: entry.service ?? known.service,
    };
  }, NOTHING_KNOWN);
}
