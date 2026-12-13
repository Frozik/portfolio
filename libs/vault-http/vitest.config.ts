import { defineProject, mergeConfig } from 'vitest/config';

import { sharedVitestConfig } from '../../vitest.shared.ts';

export default mergeConfig(
  sharedVitestConfig,
  defineProject({
    test: {
      name: 'vault-http',
      environment: 'node',
      include: ['src/**/*.{test,spec}.ts'],
    },
  })
);
