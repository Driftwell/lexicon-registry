Result: PASS

# Verification of dw-lex-0004-add-lexicon-checks (2026-12-25)

## Commands

- `bash scripts/validate.sh` on a fresh clone of the branch head: exit 0, 15 test files and 114 tests passed, about 5 minutes of wall time.
- `openspec validate dw-lex-0004-add-lexicon-checks --strict`: valid.

## Tasks, specs and design

- All 14 tasks in `tasks.md` have matching code and, where they add behaviour, tests.
- Each requirement and scenario of `lexicon-checks`, `lexicon-evolution` and `namespace-setting` is implemented, and the code follows the design.
- The tests asked for by DW-LEX-0004 are present: the evolution sample pairs, an invalid example that validates, `set-namespace` on a copy of the repository, and the publish guard.

## Extra trials

Run on a scratch clone, nothing committed. The committed tests mostly use stand-ins here, because `lexicons/` is still empty.

- Added a query, procedure, subscription, record with a blob, and object, string, array and token definitions, each with valid and invalid examples. The status check, lint and example check passed with the real generated validators.
- Copied them to `lexicons-released/` and ran `set-namespace com.drift-well.entity` (hyphenated, sharing `com` with the third-party types). No old dotted or path form was left outside `docs/spec.md` and `CHANGELOG.md`. In the renamed copy, `checks.sh` ran through all 114 tests, and the final `dist/` comparison passed.

## Minor notes (no fix needed)

- The comparison treats a changed top-level `revision` as breaking. This follows the fail-closed design, but the first type that uses `revision` will need it added to the allowed changes.
- `set-namespace` refuses any new value that contains the old one as text, including a longer last label. This only refuses more than needed.
- Signed vectors written by hand in a topic without a generator are not detected (documented in `docs/conventions.md`).
