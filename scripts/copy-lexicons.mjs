// Copies our Lexicon JSON, byte for byte, into <folder>/lexicons/ of a build. The
// status file and third-party Lexicons stay out of the package.
import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { listLexicons } from './lib/lexicons.mjs';

const root = resolve(import.meta.dirname, '..');
const [folder] = process.argv.slice(2);
if (folder === undefined) throw new Error('usage: node scripts/copy-lexicons.mjs <folder>');

const source = join(root, 'lexicons');
const target = join(root, folder, 'lexicons');
rmSync(target, { recursive: true, force: true });
for (const file of listLexicons(source)) {
  mkdirSync(dirname(join(target, file)), { recursive: true });
  copyFileSync(join(source, file), join(target, file));
}
