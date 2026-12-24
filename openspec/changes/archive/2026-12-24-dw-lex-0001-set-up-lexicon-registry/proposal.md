# Proposal

**Task:** DW-LEX-0001 — Set up the lexicon-registry repository, validation script and tests

## Why

Other Driftwell projects will use the types from this repo, so it needs a stable layout and an automatic check from the first commit. Today it holds only the spec, the session guide, a short README and the OpenSpec setup.

## What Changes

- A pnpm workspace on Node.js 22 with strict TypeScript, Vitest, ESLint and Prettier.
- The fixed layout other projects point to: `lexicons/`, `packages/lexicons/` (with `dist/`, `examples/`, `vectors/`), `docs/`, `apps/registry/` (empty).
- A types package, `@driftwell/lexicons` (`"private": true`), generated with `lex build`, with its built `dist/` committed to git.
- `com.atproto.repo.strongRef` in `third-party-lexicons/`, locked in `lexicons.json`.
- `scripts/validate.sh`: installs pnpm, packages and a checksum-verified `goat`, then lints, type checks, tests and builds, and fails when the committed `dist/` differs from a fresh build.
- README, `.gitignore`, a new `CHANGELOG.md`, and an added section in `CLAUDE.md`.

Not in this change: our own Lexicons, lint policy, examples, evolution rules and the namespace setting (DW-LEX-0004); constants, raw JSON, rule functions, install test and releases (DW-LEX-0006); the registry site; a license file (still undecided).

## Capabilities

### New Capabilities
- `repository-validation`: the single command that checks a clean clone, and what makes it fail.
- `lexicons-package`: the built types package that other projects install from a commit of this repo.
- `third-party-lexicons`: how Lexicons we reference but do not own are kept and locked.

### Modified Capabilities

None. `openspec/specs/` is empty.

## Impact

- New published paths and the package name, recorded in the changelog.
- Pinned dependencies from npm (`@atproto/lex` and development tools) and the `goat` binary from its GitHub releases.
- Running the check needs network access to the npm registry and GitHub, but no account, secret or root.
