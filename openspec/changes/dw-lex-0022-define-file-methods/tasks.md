# Tasks

Write the namespace in one piece (see `docs/conventions.md`). Nothing is published.

## 1. Lexicons

- [ ] 1.1 Add `lexicons/org/example/layer/getFile.json` and `uploadFile.json` (design, "Lexicons"; descriptions with the read rule, the response headers, the hold, the needed grant, service authentication), their `lexicons/status.json` entries (`stage-4`, `ready`), a first `docs/files.md`, `files` in `DOCUMENTS` and both types in `RULES`; verify with `node scripts/check-status.mjs`, `node scripts/lint-lexicons.mjs`, `corepack pnpm run build` and the registry tests
- [ ] 1.2 Add examples for both types: valid `params`, the JSON `output` of `uploadFile` and errors; invalid missing or bad `cid`, missing `owner`, output without `expiresAt`, undeclared error; verify with `test/examples.test.ts`
- [ ] 1.3 Update the descriptions of `requestChange` and of its `ChangeNotAllowed`, `FileNotFound` and `InvalidRecord` errors for the file rules, with no schema change; verify with `node scripts/check-evolution.mjs`

## 2. Rule functions

- [ ] 2.1 Add `src/files.ts` with the limits, headers, `fileCid`, `normalizeFileType`, `allowsUpload`, `checkUploadSize`, `fitsUploadLimit` and `holdExpiry`, exported; verify with `test/files.test.ts`: CID of known bytes is a raw CIDv1, read-only and delete-only grants refused, size edges, both limits with a file counted once, a hold never shortened
- [ ] 2.2 Add `findFileRefs`, `newFileRefs` and `checkNewFiles`, exported; verify with tests of each scenario of `file-references` for new, usable and matching references, nested blobs, a public record, and the order `ChangeNotAllowed`, `FileNotFound`, `InvalidRecord`

## 3. Vectors and flows

- [ ] 3.1 Add `scripts/vectors/files.mjs` and generate `vectors/files/cases.json` and `auth.json`; verify with `test/files-vectors.test.ts` and `node scripts/generate-vectors.mjs --check`
- [ ] 3.2 Add `test/files-model.ts` (holds, items, suggestions, grants, removal, time) and generate `state.json` and `errors.json`; verify that `test/files-vectors.test.ts` runs every case: upload-create-read; never used and gone after `expiresAt`; a suggestion past `expiresAt` accepted and the same one refused; suggestions reaching the limit, `UploadLimitReached`, then success; the item stops using the file, not readable and removed; grant removed between upload and use; guessed CID, another caller, another owner, changed type and size, `read`-only and `delete`-only grants; every cell of the error table
- [ ] 3.3 Add `test/files-flow.test.ts`: a mock server over the model and the `Client` of `@atproto/lex` with the generated types; verify that bytes with all 256 values, and a file of type `application/json`, are uploaded and read back unchanged with all response headers, and that the server stops at its size limit

## 4. Documents and release

- [ ] 4.1 Complete `docs/files.md` (methods, headers, content type, hold, limits, order of checks, errors, rules for `requestChange`, removal, export, mail not affected, vectors); verify it against the three delta specs and exported names
- [ ] 4.2 Link it from `docs/layer-methods.md` (also step 9 of its checks), `docs/layer-records.md` (suggestion), `docs/entity-uri.md` ("Files"), `docs/move.md` (what the export carries) and the root README, and describe the functions in the package README (a `ts` block must run alone); verify with the registry tests and `bash scripts/test-install.sh`
- [ ] 4.3 Add the `CHANGELOG.md` entries under `## 0.11.0`, naming both types, the exports, the vectors and the new behaviour of `requestChange`, and run `corepack pnpm run release 0.11.0`; verify the version, the exports in `dist/` and the Lexicons in `lexicons-released/`
- [ ] 4.4 Run `corepack pnpm run format`, then verify that `bash scripts/validate.sh` passes
