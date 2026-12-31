#!/usr/bin/env bash
# Installs the types package from a git commit into an empty TypeScript project,
# compiles it, validates the examples of each of our types and runs the code of
# the package's README.
#
# usage: bash scripts/test-install.sh [--load-only] [<commit>]
#
# Without a commit, the present files, committed or not, are committed to a
# temporary repository and installed from there. A commit is a full hash in the
# public repository on GitHub. --load-only only checks that the package installs
# and can be imported. Needs Node.js 22.19, git and network access, and no
# installed packages in this repository.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

load_only=''
commit=''
for argument in "$@"; do
  if [[ $argument == --load-only ]]; then
    load_only=1
  elif [[ -z $commit && $argument =~ ^[0-9a-f]{40}$ ]]; then
    commit="$argument"
  else
    echo 'usage: bash scripts/test-install.sh [--load-only] [<full commit hash>]' >&2
    exit 1
  fi
done

export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
if command -v corepack >/dev/null; then
  pnpm() { corepack pnpm "$@"; }
else
  version="$(node -p 'require(process.argv[1]).packageManager' "$root/package.json")"
  pnpm() { npx --yes "$version" "$@"; }
fi

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir "$work/consumer"

if [[ -n $commit ]]; then
  source="github:Driftwell/lexicon-registry#$commit"
else
  mkdir "$work/repository"
  cd "$root"
  # Git still lists a file that was deleted but not yet committed.
  git ls-files -z --cached --others --exclude-standard |
    while IFS= read -r -d '' file; do
      if [[ -e $file || -L $file ]]; then
        cp -P --parents -- "$file" "$work/repository"
      fi
    done
  copy() {
    git -C "$work/repository" -c user.name=test -c user.email=test@example.invalid \
      -c commit.gpgsign=false -c core.hooksPath=/dev/null "$@"
  }
  copy init -q
  copy add -A -f
  copy commit -q -m 'Working files'
  source="git+file://$work/repository#$(copy rev-parse HEAD)"
fi

node "$root/scripts/write-consumer.mjs" setup "$work/consumer"
cd "$work/consumer"
CI=true pnpm add "$source&path:/packages/lexicons"

if [[ -n $load_only ]]; then
  node --input-type=module -e '
    const loaded = await import("@driftwell/lexicons");
    if (Object.keys(loaded).length === 0) throw new Error("the package exports nothing");
    console.log(`The package loads, with ${Object.keys(loaded).length} exports.`);
  '
  exit 0
fi

# The license and the notices of third-party Lexicons travel with the package.
for file in LICENSE THIRD-PARTY-NOTICES.md; do
  if [[ ! -f node_modules/@driftwell/lexicons/$file ]]; then
    echo "The installed package lacks $file" >&2
    exit 1
  fi
done

node "$root/scripts/write-consumer.mjs" checks "$work/consumer"
pnpm exec tsc -p tsconfig.json
for program in out/*.js; do
  node "$program"
done
echo 'The package installs from a commit and works.'
