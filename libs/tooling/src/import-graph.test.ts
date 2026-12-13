import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { reachFrom } from './import-graph.ts';

describe('reachFrom', () => {
  let root = '';

  function write(file: string, content: string): void {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), content);
  }

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'import-graph-'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('follows static, type-only, dynamic and require imports, and nothing else', () => {
    write(
      'app/main.ts',
      "import { a } from './a';\nimport type { B } from './b';\nvoid import('./c');\n"
    );
    write('app/a.ts', "export const a = require('./d.js');\n");
    write('app/b.ts', 'export type B = number;\n');
    write('app/c.ts', 'export {};\n');
    write('app/d.js', 'module.exports = 1;\n');
    write('app/unused.ts', 'export {};\n');

    expect([...reachFrom(root, ['app/main.ts']).files].sort()).toEqual([
      'app/a.ts',
      'app/b.ts',
      'app/c.ts',
      'app/d.js',
      'app/main.ts',
    ]);
  });

  it('marks a workspace package it cannot resolve as reached in full', () => {
    write('app/main.ts', "import { x } from '@frozik/missing/x';\n");

    expect([...reachFrom(root, ['app/main.ts']).packages]).toEqual(['@frozik/missing']);
  });
});
