// Removes a build output folder, so that no file of an earlier build stays in it.
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';

const [folder] = process.argv.slice(2);
if (folder === undefined) throw new Error('usage: node scripts/clean.mjs <folder>');
rmSync(resolve(import.meta.dirname, '..', folder), { recursive: true, force: true });
