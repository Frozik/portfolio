import { defineProject, mergeConfig } from 'vitest/config';

import { sharedVitestConfig } from '../../vitest.shared.ts';

export default mergeConfig(
  sharedVitestConfig,
  defineProject({
    test: {
      name: 'vault-browser',
      environment: 'happy-dom',
      include: ['src/**/*.{test,spec}.ts'],
    },
  })
);
