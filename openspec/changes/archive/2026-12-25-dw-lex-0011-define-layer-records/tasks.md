# Tasks

## 1. Lexicons

- [x] 1.1 Add `layer.defs#signature` and `#proposedGrant` and the records `layer.declaration` and `task` (design table), with status entries (`stage-4`, `ready`) and valid and invalid examples, including the spec's declaration with a real key and one without `service` with an ended key. Verify with `corepack pnpm run build` and `corepack pnpm run test`; check that `task` is exported by the index.
- [x] 1.2 Add `layer.grant`, with status entry and examples, including the spec's grant. Verify with the build and tests.
- [x] 1.3 Add `layer.change`, `layer.suggestion` and `layer.publication`, with status entries and examples. The descriptions state the history limits and which rule function a reader must use. Invalid examples are wrong by their schema (content is checked in 2.3). Verify with the build, tests, `node scripts/check-status.mjs` and `node scripts/lint-lexicons.mjs`.

## 2. Rule functions and vectors

- [x] 2.1 Add `readDeclaration` and `findDeclaredKey` with tests: the four declaration cases, malformed `service` forms, the ended key and the period bounds. Verify with `corepack pnpm run test`.
- [x] 2.2 Add `checkGrant`, `grantTerms`, `PROTECTED_TYPES` and `isProtectedType` with tests: both and neither of `items` and `collections`, `create` without `collections`, unknown `access`, `operations` and `copy`, expired grant, a grant on the grant type, an item of another owner; and a test that lists every record Lexicon under `layer` and fails if one is not protected. Verify with the tests.
- [x] 2.3 Add `isHistoryRecord`, `isSuggestion` and `isPublication` with tests: a patch, record or message in an outcome, a change record or a link is refused; each operation's shape; a pending `share` and `update` written to JSON, read back, give the same CID. Verify with the tests.
- [x] 2.4 Add `scripts/vectors/layer-records.mjs`, generate `vectors/layer-records/` with every case that 2.1–2.3 name, and add a test that runs them. Verify with `node scripts/generate-vectors.mjs --check` and the tests.

## 3. Documents

- [x] 3.1 Write `docs/layer-records.md`: each record, the declaration rules (leaving a server, no fallback, invalid service), grant terms and field pointers, the confirmation state kept beside the record and carried by the export manifest, what history and outcomes keep and their limits, the closed field lists, and the protected types. Add it to `DOCUMENTS` and `RULES` of the registry site, with tests that the document is served. Verify with the site tests.
- [x] 3.2 Update `packages/lexicons/README.md` (types, functions, vectors, one `ts` example that runs on its own) and the README and `docs/conventions.md` where they list these. Verify with `bash scripts/test-install.sh` in 4.2.

## 4. Release

- [x] 4.1 Add the `0.5.0` section to `CHANGELOG.md` and run `corepack pnpm run release 0.5.0`. Verify that `dist/` and `lexicons-released/` are updated.
- [x] 4.2 Run `bash scripts/validate.sh` and verify that every step passes (`test-install.sh` uses the files present, without a commit by the session).
