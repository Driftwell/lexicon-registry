#!/usr/bin/env bash
# Checks a clean clone: installs what is needed, then lints, type checks, tests
# and builds. Needs Node.js 22.19, git, tar and network access; no root or account.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

step() { printf '\n==> %s\n' "$*"; }

step 'Node.js version'
# 22.19 is the oldest release that the pinned tools run on (undici, used by lex).
if ! node -e 'const [major, minor] = process.versions.node.split(".").map(Number);
  process.exit(major > 22 || (major === 22 && minor >= 19) ? 0 : 1)' 2>/dev/null; then
  echo "Node.js 22.19 or later is required, found: $(node --version 2>/dev/null || echo none)" >&2
  exit 1
fi

step 'pnpm'
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
if command -v corepack >/dev/null; then
  pnpm() { corepack pnpm "$@"; }
else
  version="$(node -p 'require("./package.json").packageManager')"
  pnpm() { npx --yes "$version" "$@"; }
fi
pnpm --version

step 'Install packages'
CI=true pnpm install --frozen-lockfile

step 'Install goat'
goat="$(node scripts/install-goat.mjs)"

step 'Third-party Lexicons match the lock'
node scripts/check-lock.mjs

step 'Lexicon lint'
"$goat" lex lint lexicons

step 'Generate code'
pnpm run generate

step 'Format'
pnpm run format:check

step 'Lint'
pnpm run lint

step 'Type check'
pnpm run typecheck

step 'Tests'
pnpm run test

step 'Build and compare with the committed dist/'
node scripts/clean.mjs packages/lexicons/.build/dist
pnpm exec tsc -p packages/lexicons/tsconfig.build.json --outDir packages/lexicons/.build/dist
node scripts/check-dist.mjs

step 'All checks passed'
