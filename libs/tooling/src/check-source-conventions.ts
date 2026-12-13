#!/usr/bin/env node
// Conventions the linter cannot express, checked mechanically (see
// `source-conventions.ts`). Run from the repository root:
//
//   check-source-conventions [<package directory>…] [--update-baseline]
//
// With directories it checks only those packages (Moon runs it per package); without, every one.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, normalize } from 'node:path';

import type { FileSizeBaseline } from './source-conventions.ts';
import { checkSourceConventions, MAX_LINES, nextBaseline } from './source-conventions.ts';

const BASELINE_PATH = 'libs/tooling/file-size-baseline.json';
const UPDATE_FLAG = '--update-baseline';
/** Every workspace package's sources and end-to-end specs — a new package is covered the day it appears. */
const WORKSPACE_DIRECTORIES = ['apps', 'libs'];

function allPackages(): string[] {
  return WORKSPACE_DIRECTORIES.flatMap(directory =>
    readdirSync(directory).map(name => join(directory, name))
  );
}

function sourceRoots(packages: readonly string[]): string[] {
  return packages
    .flatMap(directory => [join(directory, 'src'), join(directory, 'e2e')])
    .filter(root => existsSync(root));
}

function isInside(file: string, packages: readonly string[]): boolean {
  return packages.some(directory => file.startsWith(`${directory}/`));
}

function readBaseline(): FileSizeBaseline {
  try {
    return JSON.parse(readFileSync(BASELINE_PATH, 'utf8')) as FileSizeBaseline;
  } catch {
    return {};
  }
}

const requested = process.argv.slice(2).filter(arg => arg !== UPDATE_FLAG);
const packages =
  requested.length > 0
    ? requested.map(directory => normalize(directory).replace(/\/$/, ''))
    : allPackages();
const baseline = readBaseline();
const report = checkSourceConventions({
  roots: sourceRoots(packages),
  baseline: Object.fromEntries(
    Object.entries(baseline).filter(([file]) => isInside(file, packages))
  ),
  cwd: process.cwd(),
});

if (process.argv.includes(UPDATE_FLAG)) {
  const outside = Object.entries(baseline).filter(([file]) => !isInside(file, packages));
  const next = Object.fromEntries(
    [...outside, ...Object.entries(nextBaseline(report))].sort(([left], [right]) =>
      left.localeCompare(right)
    )
  );
  writeFileSync(BASELINE_PATH, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`baseline written: ${Object.keys(next).length} oversized files`);
  process.exit(0);
}

if (report.shrunk.length > 0) {
  console.log(
    `${report.shrunk.length} baselined file(s) shrank — run with ${UPDATE_FLAG} to lock in the gain:`
  );
  for (const [file, allowed, current] of report.shrunk) {
    console.log(`  ${file}: ${allowed} → ${current ?? `≤ ${MAX_LINES}`}`);
  }
}

if (report.problems.length > 0) {
  console.error(report.problems.join('\n'));
  console.error(`\n${report.problems.length} convention violation(s)`);
  process.exit(1);
}
console.log('source conventions ok');
