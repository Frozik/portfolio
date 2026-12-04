#!/usr/bin/env node
// `pnpm audit --prod` for the part of the workspace one pipeline ships:
//
//   audit-production --level high --tagged android     the projects Moon tags `android`
//   audit-production --level high --untagged android   everything else
//
// Exits 1 when an advisory at or above the level reaches a production dependency of a project in
// scope, 0 otherwise — so the site's deploy never waits on an advisory only the phone apps ship.

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

import type { IAuditReport } from './audit-scope.ts';
import { blockingAdvisories, isSeverity } from './audit-scope.ts';

const USAGE = 'usage: audit-production --level <severity> (--tagged <tag> | --untagged <tag>)';
const MOON_BIN = existsSync('node_modules/.bin/moon') ? 'node_modules/.bin/moon' : 'moon';
const MAX_OUTPUT_BYTES = 64 * 1024 * 1024;

function fail(message: string): never {
  process.stderr.write(`${message}\n`);
  process.exit(2);
}

function valueOf(args: readonly string[], flag: string): string | undefined {
  const index = args.indexOf(flag);
  return index === -1 ? undefined : args[index + 1];
}

function foldersTagged(tag: string): readonly string[] {
  const raw = execFileSync(MOON_BIN, ['query', 'projects', '--tags', tag], {
    encoding: 'utf8',
    maxBuffer: MAX_OUTPUT_BYTES,
  });
  const parsed = JSON.parse(raw) as { readonly projects?: readonly { readonly source: string }[] };
  return (parsed.projects ?? []).map(project => project.source);
}

const args = process.argv.slice(2);
const level = valueOf(args, '--level');
const tagged = valueOf(args, '--tagged');
const untagged = valueOf(args, '--untagged');
if (
  level === undefined ||
  !isSeverity(level) ||
  (tagged === undefined) === (untagged === undefined)
) {
  fail(USAGE);
}
const tag = tagged ?? untagged ?? fail(USAGE);
const folders = foldersTagged(tag);
if (folders.length === 0) {
  fail(`no project is tagged ${tag}`);
}

const audit = spawnSync('pnpm', ['audit', '--prod', '--json'], {
  encoding: 'utf8',
  maxBuffer: MAX_OUTPUT_BYTES,
});
const report = JSON.parse(audit.stdout) as IAuditReport;
if (report.advisories === undefined) {
  fail(`pnpm audit returned no report:\n${audit.stdout}${audit.stderr}`);
}

const blocking = blockingAdvisories(report, level, {
  kind: tagged === undefined ? 'except' : 'only',
  folders,
});
for (const advisory of blocking) {
  process.stdout.write(
    `${advisory.severity} ${advisory.packageName}: ${advisory.title}\n` +
      `  ${advisory.url}\n  reached from ${advisory.reachedFrom.join(', ')}\n`
  );
}
process.stdout.write(
  blocking.length === 0
    ? `No ${level} or worse advisory in scope.\n`
    : `${blocking.length} advisory(ies) at ${level} or worse.\n`
);
process.exit(blocking.length === 0 ? 0 : 1);
