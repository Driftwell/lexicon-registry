# Proposal

**Task:** DW-LEX-0024 — Build the scripts that publish Lexicons and check records, tested on a local PDS

## Why

Publishing a Lexicon is public and hard to undo, and a person does it later (DW-LEX-0007). The tools have to be built and tested first, so that this person only runs them.

## What Changes

- `scripts/publish-lexicons.mjs`: a dry run by default; writes only with `--confirm` and the exact list the dry run printed; refuses unsafe publications; records URI, CID and `published` in `lexicons/status.json`. A test mode publishes a test namespace to a local PDS only.
- `scripts/check-published.mjs`: resolves every `published` type through DNS and the account, and fails on any difference from the repo. Read-only.
- `scripts/check-records.mjs`: the end-to-end record check with two accounts on a configured PDS, which removes its records afterwards.
- A local test network (`@atproto/dev-env` 0.7.28, fake DNS) and tests of all three scripts, run by `bash scripts/validate.sh`.
- `docs/publishing.md` (the person's steps) and `docs/check-template.md` (record checks for later stages).
- Existing checks are adjusted so that `validate.sh` still passes after real types are marked `published`.

Nothing is published to the real network.

## Capabilities

### New Capabilities

- `lexicon-publishing`: publishing our Lexicons to an account, with its dry run, confirmation, refusals, status record, test mode and written steps.
- `published-check`: checking that published Lexicons still resolve from the network and match the repo.
- `record-check`: the end-to-end check of public records between two accounts, and the guide to write more.

### Modified Capabilities

None. `lexicon-checks`, `lexicon-evolution` and `namespace-setting` keep their requirements.

## Impact

- New files in `scripts/`, `scripts/lib/`, `tests/` and `docs/`; `README.md`, `docs/conventions.md`, `CHANGELOG.md`, `package.json`.
- New development dependency `@atproto/dev-env` 0.7.28: about 500 packages, including the native `better-sqlite3`, whose build script must be allowed in `pnpm-workspace.yaml`. The published types package and its dependencies do not change.
- No Lexicon, type or published path changes.
