import { readFile } from 'node:fs/promises';

/** The thresholds the decision on the name's main risk was taken with, before any data. */
const MIN_STRANGERS = 20;
const MIN_NAME_SHARE = 0.25;
const SHORT_BUDGET_MS = 2_000;
const LONG_BUDGET_MS = 3_000;
const PRESENTATION_ALLOWED = 1;
const PERCENT = 100;

type Line = Readonly<Record<string, string | number | boolean>>;

export interface IStrangerCall {
  readonly call: string;
  readonly network: string;
  /** Milliseconds from the call's creation to the probe seeing it: what screening and binding used up. */
  readonly addedAfterMs: number;
  /** Milliseconds from creation to the first name from the network, while the call was still ringing; null if none came. */
  readonly nameAfterMs: number | null;
  readonly nameInLog: boolean;
}

export type Decision =
  | { readonly kind: 'measure-longer'; readonly strangers: number }
  | { readonly kind: 'budget'; readonly budgetMs: number }
  | { readonly kind: 'rethink-scope' };

export interface ISummary {
  readonly strangers: number;
  readonly withName: number;
  readonly withNameAtOnce: number;
  readonly inLogButNeverLive: number;
  readonly nameDelayMs: Readonly<Record<'p50' | 'p90' | 'p95' | 'max', number | null>>;
  readonly addedAfterMs: Readonly<Record<'p50' | 'p90', number | null>>;
  readonly byNetwork: Readonly<
    Record<string, { readonly strangers: number; readonly withName: number }>
  >;
  readonly decision: Decision;
}

function hasName(line: Line): boolean {
  return line['cdn'] === 'present' || line['adn'] === 'present';
}

function percentile(sorted: readonly number[], share: number): number | null {
  if (sorted.length === 0) {
    return null;
  }
  return sorted[Math.min(sorted.length - 1, Math.ceil(share * sorted.length) - 1)] ?? null;
}

/** Incoming calls from a shown number that is no contact: the calls a name mask is for. */
export function strangerCalls(lines: readonly Line[]): readonly IStrangerCall[] {
  const byCall = Map.groupBy(
    lines.filter(line => line['kind'] === 'event'),
    line => String(line['call'])
  );
  return [...byCall].flatMap(([call, events]) => {
    const added = events.find(event => event['event'] === 'added');
    if (
      added === undefined ||
      added['dir'] !== 'in' ||
      added['num.pres'] !== PRESENTATION_ALLOWED ||
      events.some(event => event['contact'] === 'present')
    ) {
      return [];
    }
    const ended = events.find(event => event['event'] === 'state' && event['state'] !== 'RINGING');
    const whileRinging = events.filter(
      event => ended === undefined || Number(event['t']) <= Number(ended['t'])
    );
    const named = whileRinging.find(hasName);
    const row = events.find(event => event['event'] === 'row' && event['found'] === true);
    return [
      {
        call,
        network: String(added['mccmnc'] ?? 'unknown'),
        addedAfterMs: Number(added['t']),
        nameAfterMs: named === undefined ? null : Number(named['t']),
        nameInLog:
          row !== undefined &&
          (row['cnip_name'] === 'present' || row['asserted_display_name'] === 'present'),
      },
    ];
  });
}

export function decide(strangers: number, withName: number, p90: number | null): Decision {
  if (strangers < MIN_STRANGERS) {
    return { kind: 'measure-longer', strangers };
  }
  if (withName / strangers < MIN_NAME_SHARE || p90 === null || p90 > LONG_BUDGET_MS) {
    return { kind: 'rethink-scope' };
  }
  return { kind: 'budget', budgetMs: p90 <= SHORT_BUDGET_MS ? SHORT_BUDGET_MS : LONG_BUDGET_MS };
}

export function summarize(lines: readonly Line[]): ISummary {
  const calls = strangerCalls(lines);
  const named = calls.filter(call => call.nameAfterMs !== null);
  const delays = named.map(call => call.nameAfterMs ?? 0).sort((a, b) => a - b);
  const added = calls.map(call => call.addedAfterMs).sort((a, b) => a - b);
  const p90 = percentile(delays, 0.9);
  const byNetwork = Object.fromEntries(
    [...Map.groupBy(calls, call => call.network)].map(([network, group]) => [
      network,
      { strangers: group.length, withName: group.filter(call => call.nameAfterMs !== null).length },
    ])
  );
  return {
    strangers: calls.length,
    withName: named.length,
    withNameAtOnce: named.filter(call => call.nameAfterMs === call.addedAfterMs).length,
    inLogButNeverLive: calls.filter(call => call.nameInLog && call.nameAfterMs === null).length,
    nameDelayMs: {
      p50: percentile(delays, 0.5),
      p90,
      p95: percentile(delays, 0.95),
      max: delays.at(-1) ?? null,
    },
    addedAfterMs: { p50: percentile(added, 0.5), p90: percentile(added, 0.9) },
    byNetwork,
    decision: decide(calls.length, named.length, p90),
  };
}

export function parseJournal(text: string): readonly Line[] {
  return text
    .split('\n')
    .filter(line => line.trim() !== '')
    .flatMap(line => {
      try {
        return [JSON.parse(line) as Line];
      } catch {
        return [];
      }
    });
}

function describe(decision: Decision): string {
  switch (decision.kind) {
    case 'measure-longer':
      return `only ${decision.strangers} strangers: keep measuring, up to 4 weeks`;
    case 'budget':
      return `stage 1 as planned, name budget ${decision.budgetMs} ms`;
    case 'rethink-scope':
      return 'rethink the scope: number-only filter, a spoken name over Shizuku, or no Smart Dialer';
  }
}

if (import.meta.main) {
  const files = process.argv.slice(2);
  if (files.length === 0) {
    process.stderr.write('Usage: node summarize.mts name-probe-*.jsonl\n');
    process.exit(1);
  }
  const lines = (await Promise.all(files.map(file => readFile(file, 'utf8')))).flatMap(
    parseJournal
  );
  const summary = summarize(lines);
  const share = summary.strangers === 0 ? 0 : (summary.withName / summary.strangers) * PERCENT;
  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
  process.stdout.write(
    `\nStrangers: ${summary.strangers}, with a name while ringing: ${share.toFixed(0)} %, P90 ${summary.nameDelayMs.p90 ?? '—'} ms.\nDecision: ${describe(summary.decision)}.\n`
  );
}
