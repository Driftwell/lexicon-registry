Result: PASS

# Verification of dw-lex-0022-define-file-methods (DW-LEX-0022)

Checked at commit `eca204e`.

## Checks

- `bash scripts/validate.sh` on a fresh clone: exit 0 after 1770 s (about 30 minutes). 66 test files with 1509 tests passed, 16 browser tests passed, and the install from a commit worked.
- `openspec validate dw-lex-0022-define-file-methods --strict`: valid.
- `bash scripts/test-install.sh`, also run by itself: passed.

## Tasks, specs and design

- All tasks in `tasks.md` are checked, and what they name is in the repository: both Lexicons with status entries and examples, `src/files.ts` with its exports and `dist/`, the four vector files and their generator, the model, the mock server test, `docs/files.md` with its links, the changelog and release 0.11.0.
- The released copies of `getFile`, `uploadFile` and `requestChange` equal their sources.
- The requirements of `file-uploads`, `file-reads`, `file-references` and the changed `registry-site` requirement match the Lexicons, functions, documents and test model. The task's state cases, refusals and one case for each cell of its error table are in the vectors.
- `requestChange` changed in descriptions only.

No problem that needs a fix was found.

## Notes (nothing to fix)

- There is no layer server in this repository. The rules that need storage (holds, removal, order of checks, access) are shown by the in-memory model in `test/files-model.ts`, as the design says.
- The mock server of `test/files-flow.test.ts` takes the bearer value as the caller's DID and checks no token. Tokens of both methods are covered by `vectors/files/auth.json`.
- `findFileRefs` does not count the legacy blob form (`{ cid, mimeType }`). The default strict record check refuses it in a blob field (step 8, before the file checks), and `getFile` serves only what `findFileRefs` finds. A server must not use non-strict record checks here.
- `FileTooLarge`, `UploadLimitReached` and `InvalidFile` are not in `docs/spec.md`; the task adds them.
