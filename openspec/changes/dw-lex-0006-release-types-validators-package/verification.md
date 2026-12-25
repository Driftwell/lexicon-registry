Result: PASS

# Verification of dw-lex-0006-release-types-validators-package

Checked on 2026-12-25 at commit `fcd86e4`.

## Checks run

- `openspec validate dw-lex-0006-release-types-validators-package`: valid. `openspec validate --all --strict`: 12 passed.
- `bash scripts/validate.sh` on a fresh clone: passed (20 test files, 256 tests; the install test validated the examples of 6 types and ran the README's `ts` examples). The clone stayed clean.
- `bash scripts/test-install.sh --load-only` with GitHub `main` (`1e37be730ad011bdd44b146510dfc5dae7f59cea`): passed, 17 exports.
- In a scratch clone:
  - A Lexicon changed without a rebuild: `check-dist.mjs` failed and named `lexicons/org/example/license/copy.json`.
  - `set-namespace io.verifyns`: `checks.sh` and `test-install.sh` passed, with the same consumer code.
  - `release 0.1.0` again: succeeded with no diff. `release 0.2.0` without a changelog entry: refused, no file changed.

## Findings

- All 12 tasks in `tasks.md` are done. The requirements and scenarios of the four spec deltas, the design and the task description are covered. `lexicons-released/` equals `lexicons/`.
- Not repeated here: the temporary removal of `dist` from `files` (task 3.2).

No problem needs a fix.

## Notes (no action needed for this change)

- Installing `0.1.0` from GitHub can only be tried once this work is on `main` there.
- `set-namespace net.sample` makes `tests/namespace-copy.test.ts` fail, because the existing tests use `net.sample` as sample data. Another name passes. This does not affect a real namespace.
- As the design says, the release command does not check that a new Lexicon or optional field raised the middle number.
