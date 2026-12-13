#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
// Which Moon projects a commit range touches, dependencies included.
//
//   affected-projects <base> [head]        prints one project id per line
//   affected-projects <base> [head] --is <id> [--is <id>…]   exits 0 when any <id> is affected, 1 otherwise
//
// Deploy workflows ask this instead of matching paths by hand: a change in
// `libs/utils` reaches both apps, a change in `libs/components` reaches only
// the portfolio, and the answer follows the real graph rather than a list
// that silently rots. `--is` goes one step finer than Moon: a dependency's
// module counts only when the project's own files import it.

import {
  affectedProjectIds,
  changesReach,
  everythingAffectedBy,
  isModuleFile,
} from './affected.ts';
import { reachFrom } from './import-graph.ts';

// moon lives in the workspace's node_modules, which is not on PATH when this
// bin is invoked directly rather than through `pnpm exec`.
const MOON_BIN = existsSync('node_modules/.bin/moon') ? 'node_modules/.bin/moon' : 'moon';

function moon(args: readonly string[], input?: string): string {
  return execFileSync(MOON_BIN, [...args], {
    encoding: 'utf8',
    input,
    maxBuffer: 32 * 1024 * 1024,
  });
}

function changedFiles(base: string, head: string): readonly string[] {
  const raw = moon(['query', 'changed-files', '--base', base, '--head', head]);
  return (JSON.parse(raw) as { readonly files?: readonly string[] }).files ?? [];
}

function affectedProjects(files: readonly string[]): readonly string[] {
  if (files.length === 0) {
    return [];
  }
  const raw = moon(['query', 'projects', '--affected', '--downstream', 'deep'], files.join('\n'));
  return affectedProjectIds(raw);
}

type TProjectNode = {
  readonly id: string;
  readonly source: string;
  readonly dependencies: readonly string[];
};

function projectGraph(): ReadonlyMap<string, TProjectNode> {
  const parsed = JSON.parse(moon(['query', 'projects'])) as {
    readonly projects: readonly {
      readonly id: string;
      readonly source: string;
      readonly dependencies?: readonly { readonly id: string }[];
    }[];
  };
  return new Map(
    parsed.projects.map(project => [
      project.id,
      {
        id: project.id,
        source: project.source,
        dependencies: (project.dependencies ?? []).map(dependency => dependency.id),
      },
    ])
  );
}

function dependencyClosure(
  graph: ReadonlyMap<string, TProjectNode>,
  id: string
): readonly TProjectNode[] {
  const found = new Map<string, TProjectNode>();
  const pending = [...(graph.get(id)?.dependencies ?? [])];
  for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
    const node = graph.get(next);
    if (node === undefined || found.has(next)) {
      continue;
    }
    found.set(next, node);
    pending.push(...node.dependencies);
  }
  return [...found.values()];
}

function trackedModules(folder: string): readonly string[] {
  return execFileSync('git', ['ls-files', '--', folder], {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  })
    .split('\n')
    .filter(isModuleFile);
}

function binsOf(folder: string): readonly string[] {
  const manifest = `${folder}/package.json`;
  if (!existsSync(manifest)) {
    return [];
  }
  const { bin } = JSON.parse(readFileSync(manifest, 'utf8')) as {
    readonly bin?: Record<string, string>;
  };
  return Object.values(bin ?? {}).map(path => join(folder, path));
}

function packageNameOf(folder: string): string | undefined {
  const manifest = `${folder}/package.json`;
  return existsSync(manifest)
    ? (JSON.parse(readFileSync(manifest, 'utf8')) as { readonly name?: string }).name
    : undefined;
}

function reachesProject(
  graph: ReadonlyMap<string, TProjectNode>,
  id: string,
  files: readonly string[]
): boolean {
  const project = graph.get(id);
  if (project === undefined) {
    return true;
  }
  const dependencies = dependencyClosure(graph, id);
  let imported: ((file: string) => boolean) | undefined;
  const isImported = (file: string): boolean => {
    if (imported === undefined) {
      const reach = reachFrom(process.cwd(), [
        ...trackedModules(project.source),
        ...dependencies.flatMap(dependency => binsOf(dependency.source)),
      ]);
      const wholeFolders = dependencies
        .filter(dependency => reach.packages.has(packageNameOf(dependency.source) ?? ''))
        .map(dependency => `${dependency.source}/`);
      imported = candidate =>
        reach.files.has(candidate) || wholeFolders.some(folder => candidate.startsWith(folder));
    }
    return imported(file);
  };
  return changesReach(
    { root: project.source, dependencyRoots: dependencies.map(dependency => dependency.source) },
    files,
    isImported
  );
}

const [base, ...rest] = process.argv.slice(2);
if (base === undefined) {
  console.error('usage: affected-projects <base> [head] [--is <project-id>]...');
  process.exit(2);
}

const wanted = rest.flatMap((arg, index) => (rest[index - 1] === '--is' ? [arg] : []));
const head = rest[0] === undefined || rest[0] === '--is' ? 'HEAD' : rest[0];

const files = changedFiles(base, head);
const everything = everythingAffectedBy(files);
const projects = everything === null ? affectedProjects(files) : undefined;
const EVERYTHING_REASONS = {
  lockfile: 'a lockfile changed',
  'ci-environment': "CI's environment changed",
} as const;

if (wanted.length === 0) {
  console.log(
    everything === null ? projects?.join('\n') : `<all: ${EVERYTHING_REASONS[everything]}>`
  );
  process.exit(0);
}

const graph = everything === null ? projectGraph() : undefined;
const affected =
  everything !== null ||
  wanted.some(
    id =>
      (projects?.includes(id) ?? false) && (graph === undefined || reachesProject(graph, id, files))
  );
const reason =
  everything === null
    ? `projects Moon counts as affected: ${projects?.join(', ') || 'none'}${affected ? '' : '; none of the changed modules is imported'}`
    : `${EVERYTHING_REASONS[everything]}, so every project counts as affected`;
console.log(`${wanted.join(' or ')}: ${affected ? 'affected' : 'not affected'} (${reason})`);
process.exit(affected ? 0 : 1);
