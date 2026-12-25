# Tasks

Names are without the namespace in `namespace.json`. Run `corepack pnpm run build` before tests that import generated types.

## 1. Lexicons and examples

- [ ] 1.1 Let `scripts/lib/examples.mjs` and `scripts/write-consumer.mjs` check an `error` part against `main.errors`, with tests in `tests/examples.test.ts` (declared accepted, undeclared refused), and describe the part in `docs/conventions.md`; verify the test passes
- [ ] 1.2 Add `vouch.person`, `vouch.accept`, `vouch.ignore`, `vouch.getPaths` and `vouch.getCounts` under `lexicons/`, with the shapes and limits of design.md, every statement the specs require of their descriptions, and `status.json` entries; verify `node scripts/check-status.mjs`, `node scripts/lint-lexicons.mjs` and the build pass
- [ ] 1.3 Add valid and invalid examples: the spec vouch as `vouch.person/valid/spec.json`; `getPaths` one step, two steps, no result, `Forbidden`, `TemporarilyUnavailable`, three steps, `limit` 101; `getCounts` several accounts, zero, `TemporarilyUnavailable`, 51 accounts; records with a missing field; verify `vitest run packages/lexicons/test/examples.test.ts` passes

## 2. Rules, document and site

- [ ] 2.1 Add `checkVouch` and `vouchExpiryLimit` in `packages/lexicons/src/vouch.ts` and export them, with tests: valid, expired (also exactly at `expiresAt`), 13 months, exactly one year, leap day, no acceptance, older version, wrong account, self-vouch, dated ahead, malformed; verify they pass
- [ ] 2.2 Add `scripts/vectors/vouch.mjs`, generate `packages/lexicons/vectors/vouch/cases.json`, and test that every case validates against the schemas and gets its `result`; verify `node scripts/generate-vectors.mjs --check` and the test pass
- [ ] 2.3 Write `docs/vouches.md` for readers of the records and users of the queries (sections per type, the validity rules and how to read records, checking a path, counting once per voucher, ignoring, `TemporarilyUnavailable`, errors and authentication); add it to `DOCUMENTS` in `apps/registry/src/markdown.ts`, the five types to `RULES` in `content.ts`, and list it in `README.md`; verify the content and site tests pass, with a test that the document and a query page are served

## 3. Client test and package guide

- [ ] 3.1 Add `packages/lexicons/test/vouch-queries.test.ts` with the mock server and `Client` of design.md: both queries succeed; `TemporarilyUnavailable` (503, `Retry-After`) differs from a count of 0 and from no paths; `Forbidden` for another caller and for no token, also while unavailable; 51 accounts are refused; verify it passes
- [ ] 3.2 Add the `vouch` types, the rule functions, the queries with their error handling and the vector path to `packages/lexicons/README.md`, with a self-contained `ts` example; verify `bash scripts/test-install.sh` passes

## 4. Release

- [ ] 4.1 In `CHANGELOG.md`, record the five types by full name, the exports, the vectors and the document under `## 0.4.0 - <date>`, keeping an empty `## Unreleased`; run `corepack pnpm run release 0.4.0`; verify `lexicons-released/` equals `lexicons/` and `dist/` holds the new files
- [ ] 4.2 Run `bash scripts/validate.sh` and verify every check passes
