Result: PASS

# Verification of dw-lex-0015-editor-registry-queries

Checked commit `9f0a8cc`.

## Checks run

- `bash scripts/validate.sh` on a fresh clone: exit 0. 415 tests and 16 browser tests passed, the committed `dist/` matched the build, the install from a commit worked, and the tree stayed clean.
- `openspec validate dw-lex-0015-editor-registry-queries --strict`: valid.
- `lexicons-released/` equals `lexicons/`, and `dist/` holds the four new Lexicon files unchanged.

## Findings

- **Tasks:** all 9 items in `tasks.md` are done.
- **Specs:** the Lexicons, rule function, document, site and vectors match the requirements and design. Parameters, limits, defaults, known values, the required fields of the `active` part, the `EditorNotAvailable` error and the caller and update rules are as specified.
- **Scenarios:** those about schemas and the rule are covered by examples, vectors and unit tests. "Hidden editor" in search and in history, result order in `getEditors` and history paging run against the mock server.
- **Behavior of a real registry:** the order of search results, how the two version marks are set and leaving hidden editors out of search are stated in descriptions only. No registry is implemented here, which is a stated non-goal.
- **Task text:** the three queries, their limits, the tests it lists and release 0.2.0 are present. Nothing was published.

No problem needs a fix.

## Notes, no change required

- DW-LEX-0025 names only the three queries. It must publish `registry.defs` too, because two of them refer to it.
- The schema alone accepts a `hidden` result with a name. Only `isEditorResultConsistent` refuses it, as the design says.
- In `packages/lexicons/test/registry-queries.test.ts`, the mock version marked `bundleChangedWithoutVersion` has the same bundle CID as the older one. The test only checks paging, so its result is not affected.
- `docs/spec.md` defines no registry queries. They are the addition that the task records.
