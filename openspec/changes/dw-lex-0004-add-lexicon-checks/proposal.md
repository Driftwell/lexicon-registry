# DW-LEX-0004: Add Lexicon checks: lint, examples, evolution rules and a configurable namespace

## Why

A published field cannot be taken back, and the namespace is still a placeholder. The checks must exist before the first Lexicon of our own is written (DW-LEX-0005).

## What Changes

- Lexicon lint fails on warnings, unless an exception with a reason is listed.
- Each of our Lexicons needs valid and invalid JSON examples, checked with the generated validators.
- `lexicons/status.json` records each type's publishing group and state (`draft`, `ready`, `published`).
- A script of our own compares `lexicons/` with `lexicons-released/` and fails on breaking changes.
- `namespace.json` holds the namespace; `pnpm run set-namespace <new>` changes it everywhere except `docs/spec.md` and the changelog.
- Signed test vectors are written by a generator script and checked against a fresh run.
- A publish guard refuses the placeholder namespace and `draft` types, for DW-LEX-0024.
- `docs/conventions.md` states the modelling rules and explains the checks.
- All checks run in `bash scripts/validate.sh`.

## Capabilities

### New Capabilities

- `lexicon-checks`: what every Lexicon of ours must satisfy: lint, examples, status entry and documented conventions.
- `lexicon-evolution`: which changes against the last release are refused.
- `namespace-setting`: the single namespace setting, changing it, reproducible vectors and the publish guard.

### Modified Capabilities

None. The requirements of `repository-validation`, `lexicons-package` and `third-party-lexicons` stay as they are.

## Impact

- `scripts/` (new checks and commands, `validate.sh`, `generate.mjs` input, `lib/stage.mjs`), `tests/`, `package.json`.
- New files: `namespace.json`, `lexicons/status.json`, `lint-exceptions.json`, `docs/conventions.md`.
- `README.md`, `CHANGELOG.md`, `docs/reuse.md`, and two existing tests that use the placeholder name without needing it.
- No new runtime dependency of the types package, no network access beyond what validation already uses.
