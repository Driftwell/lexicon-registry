// Compares lexicons/ with the copy made at the last release, in lexicons-released/.
import { join, resolve } from 'node:path';
import { evolutionProblems } from './lib/evolution.mjs';
import { report } from './lib/report.mjs';

const root = resolve(import.meta.dirname, '..');
report(
  'Breaking changes since the last release:',
  evolutionProblems({
    lexicons: join(root, 'lexicons'),
    released: join(root, 'lexicons-released'),
    changelog: join(root, 'CHANGELOG.md'),
  }),
);
