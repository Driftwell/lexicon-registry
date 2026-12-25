Result: PASS

# Verification of dw-lex-0011-define-layer-records

Checked on 2026-12-25 at commit `8dc42f6`.

## Checks run

- `openspec validate dw-lex-0011-define-layer-records --strict`: valid.
- `bash scripts/validate.sh` on a fresh clone of the commit: exit 0. 702 tests in 37 files and 16 browser tests passed, the built output matched the committed `dist/`, and the package installed from a commit, validated its examples and ran its README code.
- Extra probes of the rule functions in the temporary clone (removed afterwards): unknown fields named `__proto__`, `constructor` or `record: null` are refused in history and outcomes. Grants with a protected type in capitals, empty `items`, a handle or a query in an item, `operations: null` or an unreadable `expiresAt` give no access.

## Findings

- **Tasks:** all 11 in `tasks.md` are done. `docs/conventions.md` (task 3.2) has no list of documents or types that needed an update.
- **Specs and design:** the requirements and scenarios of the five spec deltas are met by the Lexicons, `src/layer-records.ts`, `docs/layer-records.md`, the site's document lists, and the tests and vectors.
- **Task description:** the cases it names for tests and vectors are present, and version 0.5.0 is released with its changelog entry.

No problem needs a fix before archiving.

## Notes for later tasks (not failures)

- `isSuggestion` does not check the type of a pending `create`: neither `collection` nor the `$type` of `record` is compared with `PROTECTED_TYPES` or with each other. The method that takes change requests (DW-LEX-0012) has to refuse them.
- No function applies `fields` to a patch yet (as the design says); DW-LEX-0012 needs one.
- Keys in a declaration and in `signature` are checked as DIDs, not specifically as `did:key`. Whoever verifies signatures has to refuse other methods.
- The protected-types test looks only at records directly under `layer`. All current ones are; a record nested one level deeper would not be caught by it.
