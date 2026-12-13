import { readFileSync, realpathSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

import { parseSync } from 'oxc-parser';
import { ResolverFactory } from 'oxc-resolver';

import { isModuleFile } from './affected.ts';

const WORKSPACE_SCOPE = '@frozik/';
const REQUIRE_CALL = /\brequire\(\s*['"]([^'"]+)['"]\s*\)/g;

const resolver = new ResolverFactory({
  conditionNames: ['node', 'import', 'require', 'react-native', 'default'],
  extensions: [
    '.android.tsx',
    '.android.ts',
    '.native.tsx',
    '.native.ts',
    '.tsx',
    '.ts',
    '.mts',
    '.jsx',
    '.js',
    '.mjs',
    '.cjs',
    '.json',
  ],
});

/** What a walk reached, as repository-relative paths. */
export type TReach = {
  readonly files: ReadonlySet<string>;
  /** Workspace packages imported through a specifier the resolver could not follow: all of it counts. */
  readonly packages: ReadonlySet<string>;
};

function specifiersOf(file: string, source: string): readonly string[] {
  const { module } = parseSync(file, source);
  const dynamic = module.dynamicImports
    .map(expression => source.slice(expression.moduleRequest.start, expression.moduleRequest.end))
    .filter(literal => /^['"`].*['"`]$/.test(literal))
    .map(literal => literal.slice(1, -1));
  return [
    ...module.staticImports.map(declaration => declaration.moduleRequest.value),
    ...module.staticExports
      .flatMap(declaration => declaration.entries)
      .flatMap(entry => (entry.moduleRequest === null ? [] : [entry.moduleRequest.value])),
    ...dynamic,
    ...Array.from(source.matchAll(REQUIRE_CALL), match => match[1] ?? ''),
  ];
}

function workspacePackage(specifier: string): string | undefined {
  return specifier.startsWith(WORKSPACE_SCOPE)
    ? specifier.split('/').slice(0, 2).join('/')
    : undefined;
}

/**
 * Every file of the workspace the seeds import, transitively; type-only imports included, so a
 * type change still counts. Paths are relative to `workspace`.
 */
export function reachFrom(workspace: string, seeds: readonly string[]): TReach {
  const workspaceRoot = realpathSync(workspace);
  const files = new Set<string>();
  const packages = new Set<string>();
  const pending = [...seeds];
  for (let file = pending.pop(); file !== undefined; file = pending.pop()) {
    if (files.has(file)) {
      continue;
    }
    files.add(file);
    if (file.endsWith('.css') || file.endsWith('.json')) {
      continue;
    }
    const absolute = join(workspaceRoot, file);
    for (const specifier of specifiersOf(absolute, readFileSync(absolute, 'utf8'))) {
      const resolved = resolver.sync(dirname(absolute), specifier).path;
      if (resolved === undefined) {
        const name = workspacePackage(specifier);
        if (name !== undefined) {
          packages.add(name);
        }
        continue;
      }
      const path = relative(workspaceRoot, resolved);
      if (!path.startsWith('..') && !path.includes('node_modules') && isModuleFile(path)) {
        pending.push(path);
      }
    }
  }
  return { files, packages };
}
