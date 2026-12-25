Result: PASS

# Verification of DW-LEX-0024 (2026-12-25, commit d5d9f0f)

## Checks run

- `openspec validate dw-lex-0024-publish-and-record-check-scripts --strict`: valid.
- `bash scripts/validate.sh` on a clean clone: passed in about 7 minutes (735 tests in 40 files, 16 browser tests, `dist/` comparison, install from a commit).
- The network, publishing and record check tests again, with Node's TCP connections logged: 33 passed, and no connection left the machine.

In a throwaway clone, against a local PDS:

- A compatible change to a type already marked `published` was published as an update. This is the "compatible mistake" path of `docs/publishing.md`.
- The documented flow on the repository's own content (`set-namespace` to a test namespace, release, publish `stage-1`, check published types) worked: 5 types written, `content.images` skipped, all resolved and matched.
- After that partial publication and another release, `bash scripts/checks.sh` passed.

## Findings

- All tasks in `tasks.md` are done.
- The requirements and scenarios of `lexicon-publishing`, `published-check` and `record-check` are implemented. Each refusal of the task has a test.
- The code follows the design. Two additions to it are harmless: `LEXICON_TEST_ROOT`, read only with `--test`, and the typed wrapper for `@atproto/dev-env`, which the design allows.
- The network tests run in `validate.sh`, so `scripts/test-network.sh` is not needed.

## Minor points, not blocking

- `docs/publishing.md`, deleting left-behind records: the example types `GOAT_PASSWORD=<app password>` on the command line, which stays in the shell history. The publish and unpublish steps use `read -rs`.
- `tests/publish.test.ts`: the comment in "updates a record with a compatible change" says a type marked `published` could not change at all. Compatible changes are allowed (see above), and no test covers that update with the status left `published`.
- `tests/publish.test.ts`: the placeholder test checks only the error of the writing run, not that account and files are unchanged. The code refuses before any request.
- The task says the account is never printed. The dry run shows its handle and DID, as the spec requires, so that a person can approve the target. The password and tokens are not printed.

## Not verified

- Nothing was tried on a real PDS or with real DNS (DW-LEX-0014, DW-LEX-0007).
- The registry Docker image was not built.
