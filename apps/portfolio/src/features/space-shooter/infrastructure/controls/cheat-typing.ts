import { CHEAT_CODES, type CheatCode } from '../../domain/sim/cheat-code';

/** The longest pause between two letters of a code, in milliseconds. */
const LETTER_GAP_MS = 2000;

interface Typed {
  /** The code this letter completes. */
  readonly code: CheatCode | undefined;
  /** The letter belongs to a code being typed past its first letter: it should not act as a game key. */
  readonly swallowed: boolean;
}

const startsAny = (typed: string): boolean => CHEAT_CODES.some(code => code.startsWith(typed));

/** Follows the letters typed in a row and tells when they spell a cheat code. */
export class CheatTyping {
  private typed = '';
  private lastAt = Number.NEGATIVE_INFINITY;

  type(letter: string, atMs: number): Typed {
    const continued = atMs - this.lastAt <= LETTER_GAP_MS ? this.typed + letter : letter;
    this.lastAt = atMs;
    this.typed = startsAny(continued) ? continued : startsAny(letter) ? letter : '';
    const code = CHEAT_CODES.find(candidate => candidate === this.typed);
    const swallowed = this.typed.length > 1;
    if (code !== undefined) {
      this.typed = '';
    }
    return { code, swallowed };
  }
}
