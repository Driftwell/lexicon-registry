# Tasks

Names are without the namespace in `namespace.json`. Run `corepack pnpm run build` before tests that import generated types.

## 1. Lexicons, documents and site

- [x] 1.1 Install `community.lexicon.app.profile` and `community.lexicon.app.entry` with `lex install ... --manifest lexicons.json --lexicons third-party-lexicons` (brings `app.defs`); verify `node scripts/check-lock.mjs`, the build and `tsc -p tsconfig.json` pass
- [x] 1.2 Add `registry.service`, `registry.searchServices` and `registry.getServices`, add `serviceResult` and `activeService` to `registry.defs`, with descriptions and limits as in design.md and the specs, and the `status.json` entries; verify `check-status`, `lint-lexicons`, `check-evolution` and the build pass
- [x] 1.3 Add valid and invalid examples for the three new types (the task's example record with a real DID; missing `app`, `kind`, `url`; unknown `kind`; 0 and 51 addresses; `limit` 0 and 101) and under `registry.defs/{valid,invalid}/<def>/`; narrow `scripts/vectors/registry-editors.mjs` to the editor definitions; verify the examples test and `node scripts/generate-vectors.mjs --check` pass with the editor cases unchanged
- [x] 1.4 Write `docs/service-listing.md` and the `Service result` section of `docs/registry-queries.md` (and widen its introduction); add the document to `DOCUMENTS` in `apps/registry/src/markdown.ts` and the types to `RULES` in `content.ts`; list it in `README.md`, check `docs/reuse.md`; verify content and site tests pass, with a test that the document and the service record page with its proof rules are served

## 2. Package code and tests

- [x] 2.1 Take the `service` format check out of `readDeclaration` into a shared function, add `checkServiceRecord` and `isServiceResultConsistent` in `registry.ts` and export them, with tests of every refusal in the specs (app in another account, of another type, handle authority, `http:`, `layer` without or with a bad `service`, `blog` with one, unknown `kind` accepted, hidden with content, wrong host, `accountIndicators`); verify they and the existing declaration tests pass
- [x] 2.2 Add `scripts/vectors/registry-services.mjs`, including the full `community.lexicon.app.profile` record (name, description, status, links for website, privacy policy, terms), generate `vectors/registry-services/cases.json` and a test that runs every case; verify `generate-vectors --check` and the test pass
- [x] 2.3 Add a test with a mock HTTP server and `Client` of `@atproto/lex` that completes both queries: parsed parameters, validated output, results in order with `not-found`, search with `kind` returns active only and pages with a cursor, 51 addresses and a wrong `limit` get an error; verify it passes
- [x] 2.4 Add the queries and rule functions to `packages/lexicons/README.md` with a self-contained `ts` example; verify `bash scripts/test-install.sh` passes

## 3. Release

- [x] 3.1 In `CHANGELOG.md`, add `## 0.8.0 - <date>` with the types by full name, the new definitions, the community types now exported, the functions, vectors and document; run `corepack pnpm run release 0.8.0`; verify the version is 0.8.0, `lexicons-released/` equals `lexicons/` and `dist/` holds the new files
- [x] 3.2 Run `bash scripts/validate.sh` and verify every check passes
