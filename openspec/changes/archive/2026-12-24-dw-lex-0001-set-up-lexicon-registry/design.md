# Design

## Context

See proposal.md. Checked on 2026-12-24 in a scratch directory outside the repo, with `@atproto/lex` 0.8.5 and TypeScript 6.0:

- The machine has Node 22.22.2, npm and corepack 0.34.6, no pnpm. It is Linux x86_64.
- `lex build` accepts only one `--lexicons` directory.
- `lex install` deletes JSON files in its `--lexicons` directory that the manifest does not list.
- `lex install --ci` used no network when all locked files were present, and failed on an edited file without rewriting it or the manifest. With a file missing it tries the network.
- Generated code compiles with `skipLibCheck` off when `lib` is `esnext`, `dom`, `dom.iterable` and `types` includes `node`. Six builds gave identical hashes.
- `goat lex lint` 0.2.11 passes on a `lexicons/` folder that holds only `.gitkeep`.

## Goals / Non-Goals

**Goals:** a layout and check that later tasks extend without renaming anything.

**Non-Goals:** see "Not in this change" in the proposal.

## Decisions

**Versions, pinned exactly.** `@atproto/lex` 0.8.5; pnpm 10.34.10 in `packageManager` (install from git was tried with pnpm 10, per DW-LEX-0006; 12 exists); TypeScript 6.0.3 (7.x is out of range for `typescript-eslint`); `@types/node` 22.x; current Vitest, ESLint, `typescript-eslint` and Prettier releases that support Node 22. `pnpm-lock.yaml` is committed and installs use `--frozen-lockfile`.

**Node.js 22.19 is the minimum.** `@atproto/lex` 0.8.5 installs `undici` 8, which needs 22.19 (on 22.0.0 `lex` crashed with a `TypeError`). `engines` and `validate.sh` name 22.19, instead of pinning older dependencies to reach early 22 releases. The built package itself loads on 22.0.0.

**pnpm through corepack**, as `corepack pnpm` with the download prompt off; `npx --yes pnpm@10.34.10` when corepack is absent (Node 25+). No `corepack enable`, which can need root. So scripts must not call a bare `pnpm` from inside another script.

**goat.** `scripts/` keeps version 0.2.11 and the SHA-256 of the archive for each supported platform, and downloads into ignored `.tools/`. The archive is verified on every run, then unpacked. Values, which match the release's asset digests:
- `goat_Linux_x86_64.tar.gz`: `78b8be777feb291dbb3ffa40d6725af982b0d8340953d2202603bab29e303570` (also downloaded and hashed)
- `goat_Linux_arm64.tar.gz`: `def52397762343c0259711322202ea0a27348f845f00e81e6b5d94789c22426f`

Only Linux is supported, as the task names Linux binaries. Other systems get a clear error.

**goat lint now** runs on `lexicons/` with its default behaviour, so the binary is exercised. Failing on warnings and listed exceptions belong to DW-LEX-0004.

**One staging folder for code generation.** A script copies `lexicons/` and `third-party-lexicons/` into an ignored `.build/lexicons`, failing if both have the same path, and runs `lex build --clear --index-file` into ignored `packages/lexicons/src/generated/`. A hand-written `src/index.ts` re-exports it. Building the two folders separately would break references between them.

**Plain `tsc` build**, ESM with declarations and no source maps, so output does not depend on where it is written. `.gitattributes` sets LF line endings. A bundler would add a tool and nothing needed.

**Compare, don't overwrite.** `validate.sh` builds into ignored `packages/lexicons/.build/dist` and a small script compares file lists and bytes with `dist/`, then checks `git ls-files -o -i --exclude-standard` for ignored files in `dist/`. `pnpm run build` is the only thing that writes `dist/`. Rebuilding in place and using `git diff` was rejected: it wipes uncommitted manual edits, and it fails on a legitimate change that the manager has not committed yet.

**Lock check before `lex install --ci`.** The script first fails if a lock entry has no file or a file has no lock entry, so validation never fetches from the network or lets `lex install` delete a stray file. `lex install` is only ever pointed at `third-party-lexicons/`.

**Order in `validate.sh`:** Node version, pnpm, install, goat, lock check, goat lint, code generation, Prettier check, ESLint, type check, tests, build and compare. Generation comes early because lint and type checks need it. `set -euo pipefail`.

**Formatting scope.** Prettier and ESLint skip generated and built files, Markdown, `openspec/`, the agent skill folders, `third-party-lexicons/` and `lexicons.json`.

## Risks / Trade-offs

- [`dist/` goes stale after a source change] → the check fails and says to run the build.
- [A tool upgrade changes the output] → exact versions; rebuild and commit `dist/` with the upgrade.
- [npm or GitHub unreachable] → the check fails; it cannot pass offline on a clean clone.
- [Tests read the committed `dist/`, which may be stale] → the compare step in the same run fails.
