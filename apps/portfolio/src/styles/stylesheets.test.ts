import { readFileSync } from 'node:fs';
import { dirname, join, matchesGlob, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { readImports, staticGraph } from '../app/import-graph.test-support';

const STYLES = dirname(fileURLToPath(import.meta.url));
const SOURCE_ROOT = resolve(STYLES, '..');
const LANDING_STYLESHEET = join(STYLES, 'landing.css');
const APP_STYLESHEET = join(STYLES, 'app.css');
const ENTRY = join(SOURCE_ROOT, 'main.tsx');
// The CV is drawn by react-pdf, not by the DOM: it needs no stylesheet.
const CV_DOCUMENT = join(SOURCE_ROOT, 'features/welcome/presentation/pdf/generateCvPdf.tsx');
// Demo routes render inside the inner layout, which brings the app stylesheet for all of them.
const DEMO_FEATURES = join(SOURCE_ROOT, 'features');
const LANDING_FEATURE = join(SOURCE_ROOT, 'features/welcome');

function landingSources(): { readonly included: string[]; readonly excluded: string[] } {
  const stylesheet = readFileSync(LANDING_STYLESHEET, 'utf8');
  const directives = [...stylesheet.matchAll(/^@source (not )?'([^']+)';$/gm)];
  const toGlob = (path: string) => {
    const absolute = resolve(STYLES, path);
    return /\.[a-z]+$/.test(path) ? absolute : `${absolute}/**`;
  };
  return {
    included: directives.filter(([, not]) => not === undefined).map(([, , path]) => toGlob(path)),
    excluded: directives.filter(([, not]) => not !== undefined).map(([, , path]) => toGlob(path)),
  };
}

function paintsMarkup(file: string): boolean {
  return file.endsWith('.tsx') || /\bclass(Name)?\s*[:=]/.test(readFileSync(file, 'utf8'));
}

const landing = staticGraph(ENTRY);

describe('the landing stylesheet', () => {
  it('is the only stylesheet the landing loads before it paints', () => {
    const stylesheets = [...landing].filter(file => file.endsWith('.css'));

    expect(stylesheets).toEqual([LANDING_STYLESHEET]);
  });

  it('scans every module the landing renders and nothing it loads later', () => {
    const { included, excluded } = landingSources();
    const scanned = (file: string) =>
      included.some(glob => matchesGlob(file, glob)) &&
      !excluded.some(glob => matchesGlob(file, glob));

    const missed = [...landing]
      .filter(file => !file.endsWith('.css') && !file.includes('.test.') && paintsMarkup(file))
      .filter(file => !scanned(file));
    const lazyButScanned = [...landing]
      .flatMap(file => readImports(file).dynamic)
      .filter(file => file.startsWith(LANDING_FEATURE) && file !== CV_DOCUMENT && scanned(file));

    expect(missed.map(file => relative(SOURCE_ROOT, file))).toEqual([]);
    expect(lazyButScanned.map(file => relative(SOURCE_ROOT, file))).toEqual([]);
  });

  it('leaves the rest to the app stylesheet, which every lazy interface brings', () => {
    const lazyInterfaces = [
      ...new Set([...landing].flatMap(file => readImports(file).dynamic)),
    ].filter(
      file =>
        file.endsWith('.tsx') &&
        file !== CV_DOCUMENT &&
        (!file.startsWith(DEMO_FEATURES) || file.startsWith(LANDING_FEATURE))
    );

    const unstyled = lazyInterfaces.filter(file => !staticGraph(file).has(APP_STYLESHEET));

    expect(lazyInterfaces.length).toBeGreaterThan(0);
    expect(unstyled.map(file => relative(SOURCE_ROOT, file))).toEqual([]);
  });
});
