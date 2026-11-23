/** One line of kody.su's table: the prefixes of a range, its network and its region as written. */
export interface IKodyRow {
  readonly prefixes: readonly string[];
  readonly operator: string;
  readonly region: string;
}

const MOBILE_LINK = /href="\/mobile\/(9\d\d)"/g;
const TABLE = /<table class="tbnum">([\s\S]*?)<\/table>/;
const ROW =
  /<tr>\s*<td class="def">([\s\S]*?)<\/td>\s*<td>([\s\S]*?)<\/td>\s*<td>([\s\S]*?)<\/td>\s*<\/tr>/g;
/** The page writes the code before a row's first entry: `986-1375xxx`. */
const CODE_DASH = /^\d{3}-/;
/** `1375xxx`: the digits a range starts with, one `x` per free digit. */
const PREFIX = /^(\d*)x+$/;
const NUMBER = /^\d+$/;
const BETWEEN = '...';
const TAG = /<[^>]*>/g;
const ENTITY = /&(amp|quot|#39|nbsp|lt|gt);/g;
const ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  quot: '"',
  '#39': "'",
  nbsp: ' ',
  lt: '<',
  gt: '>',
};
const DECIMAL = 10;

function textOf(markup: string): string {
  return markup
    .replace(TAG, ' ')
    .replace(ENTITY, (_entity, name: string) => ENTITIES[name] ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The fewest prefixes covering the numbers from `low` to `high`, both written with all digits. */
export function prefixesBetween(low: string, high: string): readonly string[] {
  const prefixes: string[] = [];
  const end = Number(high);
  let next = Number(low);
  while (next <= end) {
    let size = 1;
    let free = 0;
    while (next % (size * DECIMAL) === 0 && next + size * DECIMAL - 1 <= end) {
      size *= DECIMAL;
      free += 1;
    }
    prefixes.push(
      String(next)
        .padStart(low.length, '0')
        .slice(0, low.length - free)
    );
    next += size;
  }
  return prefixes;
}

/** A cell's entries: `1375xxx` a range, `0135000` one number, `0135000 ... 0135049` the numbers between. */
function cellPrefixes(cell: string): readonly string[] {
  const entries = textOf(cell).replace(CODE_DASH, '').split(' ');
  return entries.flatMap((entry, index) => {
    if (entry === BETWEEN || entries[index - 1] === BETWEEN) {
      return [];
    }
    if (entries[index + 1] === BETWEEN) {
      const high = entries[index + 2] ?? '';
      return NUMBER.test(entry) && NUMBER.test(high) ? prefixesBetween(entry, high) : [];
    }
    return [PREFIX.exec(entry)?.[1] ?? (NUMBER.test(entry) ? entry : null)].filter(
      (prefix): prefix is string => prefix !== null
    );
  });
}

/** The codes of the index page of mobile numbers, in its order, each once. */
export function kodyCodes(html: string): readonly string[] {
  return [...new Set([...html.matchAll(MOBILE_LINK)].map(match => match[1]))];
}

/**
 * The rows of a code's page, prefixes written with the country code; `null` when the page has no
 * table of ranges, which is a page the parser does not understand rather than a code without
 * numbers.
 */
export function kodyRows(code: string, html: string): readonly IKodyRow[] | null {
  const table = TABLE.exec(html);
  if (table === null) {
    return null;
  }
  return [...table[1].matchAll(ROW)].map(([, cell, operator, region]) => ({
    prefixes: cellPrefixes(cell).map(prefix => `7${code}${prefix}`),
    operator: textOf(operator),
    region: textOf(region),
  }));
}
