import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores([
    '**/dist/',
    '**/.build/',
    '.tools/',
    'packages/lexicons/src/generated/',
    'openspec/',
    '.agents/',
    '.claude/',
    'third-party-lexicons/',
  ]),
  js.configs.recommended,
  tseslint.configs.strict,
  {
    // TypeScript already reports undefined names, in .mjs files too (checkJs).
    rules: { 'no-undef': 'off' },
  },
);
