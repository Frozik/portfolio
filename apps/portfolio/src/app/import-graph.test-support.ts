import { readFileSync } from 'node:fs';
import { dirname } from 'node:path';

import { parseSync } from 'oxc-parser';
import { ResolverFactory } from 'oxc-resolver';

/** What one module pulls in, resolved: our own files, and npm packages by name. */
type ModuleImports = {
  readonly static: readonly string[];
  readonly dynamic: readonly string[];
  readonly packages: readonly string[];
};

const resolver = new ResolverFactory({
  conditionNames: ['import', 'browser', 'default'],
  extensions: ['.tsx', '.ts', '.js'],
});

const importsCache = new Map<string, ModuleImports>();

function packageName(specifier: string): string {
  const segments = specifier.split('/');
  return specifier.startsWith('@') ? segments.slice(0, 2).join('/') : (segments[0] ?? specifier);
}

function staticSpecifiers(module: ReturnType<typeof parseSync>['module']): string[] {
  return [
    ...module.staticImports
      .filter(
        declaration =>
          declaration.entries.length === 0 || declaration.entries.some(entry => !entry.isType)
      )
      .map(declaration => declaration.moduleRequest.value),
    ...module.staticExports
      .flatMap(declaration => declaration.entries)
      .flatMap(entry =>
        entry.moduleRequest === null || entry.isType ? [] : [entry.moduleRequest.value]
      ),
  ];
}

export function readImports(file: string): ModuleImports {
  const cached = importsCache.get(file);
  if (cached !== undefined) {
    return cached;
  }
  const source = readFileSync(file, 'utf8');
  const { module } = parseSync(file, source);
  const resolve = (specifier: string) => ({
    specifier,
    path: resolver.sync(dirname(file), specifier).path,
  });
  const ownFiles = (specifiers: readonly string[]) =>
    specifiers
      .map(resolve)
      .flatMap(({ path }) => (path === undefined || path.includes('node_modules') ? [] : [path]));
  const statics = staticSpecifiers(module);
  const dynamics = module.dynamicImports
    .map(expression => source.slice(expression.moduleRequest.start, expression.moduleRequest.end))
    .filter(literal => /^['"].*['"]$/.test(literal))
    .map(literal => literal.slice(1, -1));
  const imports = {
    static: ownFiles(statics),
    dynamic: ownFiles(dynamics),
    packages: statics
      .map(resolve)
      .filter(({ path }) => path?.includes('node_modules') === true)
      .map(({ specifier }) => packageName(specifier)),
  };
  importsCache.set(file, imports);
  return imports;
}

/** Every file of ours reached from `entry` without crossing an `import()`; stylesheets included. */
export function staticGraph(entry: string): ReadonlySet<string> {
  const reached = new Set<string>();
  const pending = [entry];
  for (let file = pending.pop(); file !== undefined; file = pending.pop()) {
    if (reached.has(file)) {
      continue;
    }
    reached.add(file);
    if (!file.endsWith('.css')) {
      pending.push(...readImports(file).static);
    }
  }
  return reached;
}
