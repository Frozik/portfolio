import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { readImports, staticGraph } from './import-graph.test-support';

const SOURCE_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REPOSITORY_ROOT = join(SOURCE_ROOT, '../../..');
const LANDING_FEATURE = join(SOURCE_ROOT, 'features/welcome');

const landing = [...staticGraph(join(SOURCE_ROOT, 'main.tsx'))].filter(
  file => !file.endsWith('.css')
);

// Everything here is downloaded before the landing paints. A new entry is a decision, not a side
// effect: load it on interaction or navigation instead, or add it here on purpose.
describe('the code the landing loads before it paints', () => {
  it('comes from these npm packages only', () => {
    const packages = new Set(landing.flatMap(file => readImports(file).packages));

    expect([...packages].toSorted()).toEqual([
      'class-variance-authority',
      'clsx',
      'lodash-es',
      'lucide-react',
      'react',
      'react-dom',
      'react-router-dom',
      'tailwind-merge',
      'temporal-polyfill',
      'usehooks-ts',
    ]);
  });

  it('comes from the landing feature and these shared folders only', () => {
    const folders = new Set(
      landing
        .filter(file => !file.startsWith(LANDING_FEATURE))
        .map(file => relative(REPOSITORY_ROOT, dirname(file)))
    );

    expect([...folders].toSorted()).toEqual([
      'apps/portfolio/src',
      'apps/portfolio/src/app',
      'apps/portfolio/src/app/bootstrap',
      'apps/portfolio/src/app/components',
      'apps/portfolio/src/app/hooks',
      'apps/portfolio/src/app/offline',
      'apps/portfolio/src/app/prerender',
      'apps/portfolio/src/app/translations',
      'apps/portfolio/src/assets',
      'apps/portfolio/src/icons',
      'apps/portfolio/src/shared/components',
      'apps/portfolio/src/shared/hooks',
      'apps/portfolio/src/shared/i18n',
      'apps/portfolio/src/shared/lib',
      'apps/portfolio/src/shared/webmcp',
      'apps/portfolio/src/sw',
      'libs/components/src/components',
      'libs/components/src/hooks',
      'libs/components/src/ui',
      'libs/utils/src/assert',
      'libs/utils/src/date',
      'libs/utils/src/i18n',
      'libs/utils/src/service-worker',
      'libs/utils/src/webmcp',
    ]);
  });
});
