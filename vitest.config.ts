import { defineConfig } from 'vitest/config';

// Every package owns its Vitest project (`<package>/vitest.config.ts`), and Moon runs each one as
// that package's `test` task. This aggregate is for a whole-repository run: watch mode and
// coverage.
export default defineConfig({
  test: {
    projects: ['apps/*/vitest.config.ts', 'libs/*/vitest.config.ts'],
    coverage: {
      provider: 'v8',
      include: ['apps/*/src/**/*.{ts,tsx}', 'libs/*/src/**/*.{ts,tsx}'],
      exclude: ['**/*.test.*', '**/*.test-helper*', '**/translations/**'],
      reporter: ['text', 'html'],
    },
  },
});
