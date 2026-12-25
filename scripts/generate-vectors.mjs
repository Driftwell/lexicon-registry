// Writes the test vectors of the generators in scripts/vectors/.
// With --check, compares them with the committed files and changes nothing.
import { join, resolve } from 'node:path';
import { report } from './lib/report.mjs';
import { vectorProblems, writeVectors } from './lib/vectors.mjs';

const root = resolve(import.meta.dirname, '..');
const generators = join(root, 'scripts/vectors');
const vectors = join(root, 'packages/lexicons/vectors');

if (process.argv.includes('--check')) {
  report(
    'Test vectors differ from a fresh run of "node scripts/generate-vectors.mjs":',
    await vectorProblems(generators, vectors),
  );
} else {
  await writeVectors(generators, vectors);
}
