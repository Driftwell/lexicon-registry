// Generates packages/lexicons/src/generated/ from the Lexicon JSON.
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { stageLexicons } from './lib/stage.mjs';

const root = resolve(import.meta.dirname, '..');
const staged = join(root, '.build/lexicons');

stageLexicons([join(root, 'lexicons'), join(root, 'third-party-lexicons')], staged);
execFileSync(
  join(root, 'node_modules/.bin/lex'),
  [
    'build',
    '--lexicons',
    staged,
    '--out',
    join(root, 'packages/lexicons/src/generated'),
    '--clear',
    '--index-file',
  ],
  { stdio: 'inherit' },
);
