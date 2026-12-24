Result: PASS

# Verification of dw-lex-0001-set-up-lexicon-registry

Task: DW-LEX-0001. No problems found that need a fix.

## Checks run (2026-12-24, on fresh clones of the apply commit)

| Check | Result |
| --- | --- |
| `openspec validate dw-lex-0001-set-up-lexicon-registry` (also `--strict`) | Passes |
| `bash scripts/validate.sh`, Node 22.22.2, empty home folder | Exit 0, 24 tests, about 2.5 minutes, `git status` clean |
| Same, Node 22.19.0 | Exit 0 |
| Same, without corepack or pnpm on `PATH` (the `npx` path) | Exit 0 |
| Node 22.18.0 | Stops and names 22.19 |
| `dist/index.js` edited by hand, uncommitted | Fails, names the file, leaves the edit in place |
| Committed edit, added file and removed file in `dist/` | Fails, names all three |
| A `dist/` file ignored by git | Fails, names the file |
| Edited third-party Lexicon | Fails in `lex install --ci` |
| README commands: install, build, `lex install`, `format` | Run as written, no changes to tracked files |
| A temporary `org.example.license.statement` that references `strongRef`, built | `validate.sh` exits 0 |

## Against tasks, specs and design

- All tasks in `tasks.md` are done. Tasks 1.1 to 4.2 match the files in the repository.
- Every requirement and scenario of the three specs is met. A missing or unlisted third-party file and a wrong `goat` checksum are covered by tests in `tests/`.
- The publish scenario was checked only through `"private": true`; no publish was attempted.
- The code follows the design's decisions, including the step order in `validate.sh`.
- The layout matches the task's table. `docs/spec.md` is unchanged and `CLAUDE.md` was only added to. No secrets or email addresses were found in the new files.

## Notes (no action needed in this change)

- The minimum is Node.js 22.19, while the task and `CLAUDE.md` say Node 22. The reason is recorded in `design.md`, and the README, `engines` and the spec state 22.19.
- Installing the package from a commit of this repository was not tested; that belongs to DW-LEX-0006.
