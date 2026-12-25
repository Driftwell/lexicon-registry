// Lints our Lexicons with the pinned goat, which install-goat.mjs puts in .tools/.
import { join, resolve } from 'node:path';
import { GOAT_VERSION } from './lib/goat.mjs';
import { lintProblems } from './lib/lint.mjs';
import { report } from './lib/report.mjs';

const root = resolve(import.meta.dirname, '..');
report(
  'Lexicon lint (exceptions go in lint-exceptions.json):',
  lintProblems({
    dir: join(root, 'lexicons'),
    exceptions: join(root, 'lint-exceptions.json'),
    goat: join(root, '.tools', `goat-${GOAT_VERSION}`, 'goat'),
  }),
);
