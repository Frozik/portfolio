import type { TResult } from '@frozik/utils/result/result';

import type { INumberingBlock } from '../numbering/numbering-blocks';

export type TNumberingSourceFailure =
  | { readonly kind: 'offline' }
  | { readonly kind: 'http'; readonly status: number }
  | { readonly kind: 'unreadable' };

/** A site that tells which network numbers belong to, read one page per code. */
export interface INumberingSource {
  readonly name: string;
  /** The part of the catalogue it answers for, by leading digits: `79` for Russia's mobiles. */
  readonly scope: readonly string[];
  /** The codes the site has a page for: `7986` for +7 986. */
  codes(): Promise<TResult<readonly string[], TNumberingSourceFailure>>;
  block(code: string): Promise<TResult<INumberingBlock, TNumberingSourceFailure>>;
}
