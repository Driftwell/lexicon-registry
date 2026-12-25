#!/usr/bin/env bash
# The checks of validate.sh that run after its installs, without network access.
# Needs installed packages and goat.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
PATH="$PWD/node_modules/.bin:$PATH"

step() { printf '\n==> %s\n' "$*"; }

step 'Third-party Lexicons match the lock'
node scripts/check-lock.mjs

step 'Type names and status file'
node scripts/check-status.mjs

step 'Lexicon lint'
node scripts/lint-lexicons.mjs

step 'Breaking changes'
node scripts/check-evolution.mjs

step 'Test vectors'
node scripts/generate-vectors.mjs --check

step 'Generate code'
node scripts/generate.mjs

step 'Format'
prettier --check .

step 'Lint'
eslint .

step 'Type check'
tsc -p tsconfig.json

# Includes the check of the examples.
step 'Tests'
vitest run

step 'Build and compare with the committed dist/'
node scripts/clean.mjs packages/lexicons/.build/dist
tsc -p packages/lexicons/tsconfig.build.json --outDir packages/lexicons/.build/dist
node scripts/copy-lexicons.mjs packages/lexicons/.build/dist
node scripts/check-dist.mjs
