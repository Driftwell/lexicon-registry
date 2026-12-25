#!/usr/bin/env bash
# Checks a clean clone: installs what is needed, then lints, type checks, tests,
# builds, runs the browser tests and installs the package from a commit into an empty project. Needs Node.js 22.19, git, tar and network access; no root or account.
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
node scripts/install-goat.mjs

step 'Install the test browser'
node scripts/install-browser.mjs

bash scripts/checks.sh

step 'Install the package from a commit'
bash scripts/test-install.sh

step 'All checks passed'
