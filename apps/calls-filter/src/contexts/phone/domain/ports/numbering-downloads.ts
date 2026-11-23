import type { Temporal } from 'temporal-polyfill';

import type { INumberingBlock } from '../numbering/numbering-blocks';

/** A download under way or paused: the codes the source listed and how many are read. */
export interface INumberingDraft {
  readonly codes: readonly string[];
  readonly done: number;
}

/**
 * The downloads of the sources, kept beside the catalogue: each page read is kept at once, and
 * the catalogue takes a source's pages only when every one is in.
 */
export interface INumberingDownloads {
  draft(source: string): Promise<INumberingDraft | null>;
  start(source: string, codes: readonly string[]): Promise<void>;
  /** Keeps one page read: the block of the next code. */
  keep(source: string, block: INumberingBlock): Promise<void>;
  /** Lays the source's pages over the catalogue in place of what it held under their codes. */
  finish(source: string, at: Temporal.Instant): Promise<void>;
  discard(source: string): Promise<void>;
}
