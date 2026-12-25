Result: PASS

# Verification of dw-lex-0010-define-vouch-lexicons (DW-LEX-0010)

Checked at commit 868b950.

## Checks run

- `bash scripts/validate.sh` on a fresh local clone: passed (617 tests, 16 browser tests, comparison with the committed `dist/`, install from a commit). The clone had no changes afterwards.
- `openspec validate dw-lex-0010-define-vouch-lexicons`, also with `--strict`: passed.
- `generate-vectors.mjs --check`, `check-status.mjs` and `lint-lexicons.mjs`: passed.
- The five type pages of the registry site and `/docs/vouches` were rendered with a temporary test (removed): each page answers 200 and shows its rule sections and examples.

## Tasks

All 10 tasks in `tasks.md` are done: the `error` example part and its tests, the five Lexicons with status entries, the examples, `checkVouch` and `vouchExpiryLimit` with tests, the generated vectors, the document and site entries, the mock server and client test, the package guide, release 0.4.0 (`lexicons-released/` equals `lexicons/`) and the validator run.

## Specs and design

- `vouch-records`: record shapes, the descriptions of `person` and `ignore`, the validity rules (order of reasons, leap day, 5 minutes ahead, acceptance by URI, CID and account) and the vectors match.
- `vouch-queries`: parameters, limits, errors and descriptions of both queries match. No score, verification mark or viewer in `getCounts`.
- `lexicon-checks`: a declared error is accepted, an undeclared one refused.
- `registry-site`: the vouches document is served; `docs/spec.md` is still not.
- The task's required tests and examples are all present.

## Remarks, no fix needed

- The install check (`scripts/write-consumer.mjs`) checks only the name of an `error` part, not extra fields. The repository's example check does both, which is what the spec requires.
- Only the `getPaths` page and the document have their own site test, and `/docs/vouches` is not in the browser accessibility tests.
- Publishing to the network is not part of this task (DW-LEX-0025).
