Result: PASS

# Verification of DW-LEX-0017

## Checks run

On a fresh clone of the commit under review (`e0cab9d`):

- `openspec validate dw-lex-0017-define-service-listing --strict`: valid.
- `bash scripts/validate.sh`: exit 0, all checks passed (1086 tests, 16 browser tests, the build compared with the committed `dist/`, and the package install from a commit).

## Findings

- **Tasks:** all 10 tasks in `tasks.md` are done. `lexicons-released/` equals `lexicons/`, the package version is 0.8.0, and the changelog has its entry.
- **Specs and design:** the record, the two queries, the result definitions, the rule functions, the proof rules, the vectors and the served document match the three spec deltas and `design.md`. The `registry-site` delta keeps the existing scenarios and adds one.
- **Task tests:** the listed refusals and the unknown `kind` are in the unit tests and in `vectors/registry-services/cases.json`, as is a profile record with name, description, status and the three links. A mock server and client complete both queries.
- **Third-party Lexicons:** `community.lexicon.app.profile`, `entry` and `defs` are locked, with the CIDs that `docs/reuse.md` names.

No problem needs a fix.

## Notes (not failures)

- `isServiceResultConsistent` does not check that `uri` names a `registry.service` record. The spec does not ask for this.
- The scenario "No proof" (status `invalid`, not in search results) is a rule for registries. It is stated in the Lexicon and the documents; no registry serves these queries and no proof checker is built, as the design's non-goals say.
