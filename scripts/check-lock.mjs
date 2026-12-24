import { join, resolve } from 'node:path';
import { checkLock } from './lib/lock.mjs';

const root = resolve(import.meta.dirname, '..');
const problems = checkLock({
  manifest: join(root, 'lexicons.json'),
  dir: join(root, 'third-party-lexicons'),
  lex: join(root, 'node_modules/.bin/lex'),
});

if (problems.length > 0) {
  console.error('third-party-lexicons/ does not match lexicons.json:');
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
