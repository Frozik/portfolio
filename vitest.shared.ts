import { defineProject } from 'vitest/config';

// What every package's Vitest project shares; each `vitest.config.ts` merges it with its own
// environment and files.
export const sharedVitestConfig = defineProject({
  // Golden vault and SafeInCloud files are binary fixtures, imported as data URLs (`?inline`) so the same tests run in a browser.
  assetsInclude: ['**/*.pwv', '**/*.db'],
  test: {
    globals: true,
    // A timeout only stops a hung test. The default 5 s measured the runner instead: the whole
    // suite in parallel on a two-core CI runner runs CPU-bound tests many times slower than locally.
    testTimeout: 30_000,
    hookTimeout: 30_000,
    // Node 25+ defines its own `localStorage`, unusable without a backing file, and it shadows happy-dom's.
    execArgv: ['--no-webstorage'],
  },
});
