// Checks the type names of our Lexicons and lexicons/status.json.
import { join, resolve } from 'node:path';
import { readNamespace } from './lib/namespace.mjs';
import { report } from './lib/report.mjs';
import { statusProblems } from './lib/status.mjs';

const root = resolve(import.meta.dirname, '..');
report(
  'Problems with type names or lexicons/status.json:',
  statusProblems(join(root, 'lexicons'), readNamespace(root)),
);
