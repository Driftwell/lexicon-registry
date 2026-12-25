Result: PASS

# Verification of dw-lex-0005-define-stage-1-lexicons (2026-12-25)

## Checks run

- `bash scripts/validate.sh` on a fresh copy of the working tree (tracked and new files, no ignored ones, so no `node_modules`, tools or build output): passed, 19 test files and 229 tests, including the build and comparison with the committed `dist/`. The copy was not a git clone of a commit, because the work is not committed yet.
- `openspec validate dw-lex-0005-define-stage-1-lexicons` (also with `--strict`): valid.

## Findings

- **Tasks:** the work of all tasks in `tasks.md` is present.
- **Specs and design:** read the schemas, rule code, tests, examples, vectors and the three documents against the five specs, the design and the task. No missing requirement or scenario found.
- **Task list:** the four records and two objects are there in group `stage-1`, `content.images` is `draft`, the spec examples are valid examples, the listed invalid examples and vector cases exist, and the added fields and default choices are in `docs/public-records.md`.
- **Contracts:** the new types, exports and third-party Lexicons are in `CHANGELOG.md`. All six types have a row in `docs/reuse.md`.

## Notes, not failures

- `checkAddressProof` accepts any record collection in `uri`; the caller has to pass the address of a publication. The specs do not ask for this check, and the service's signature covers the whole address.
- With two items for the same `src`, `matchImages` reports `repeated-src` and uses the first valid one, while `isArticleModified` counts the blobs of both.

## Left for later (outside this change)

- The reader test of images (DW-BLOG-0002), which decides whether `content.images` stays as it is.
