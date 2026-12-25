# Tasks

Names are without the namespace in `namespace.json`. Run `corepack pnpm run build` before tests that import generated types.

## 1. Lexicons, rules and site

- [x] 1.1 Add `registry.defs`, `registry.searchEditors`, `registry.getEditors` and `registry.listEditorVersions` under `lexicons/`, with shapes, limits and descriptions (including the caller duties and update rules) as in design.md and the spec, and their `status.json` entries; verify `node scripts/check-status.mjs`, `node scripts/lint-lexicons.mjs` and the build pass
- [x] 1.2 Add valid and invalid examples: per query `params`/`output` (all three filters, no parameter, 51 and 0 addresses, `limit` 0 and 101, every status, hidden with a reason, not-found in order) and `registry.defs/{valid,invalid}/<def>/`; verify `vitest run packages/lexicons/test/examples.test.ts` passes
- [x] 1.3 Write `docs/registry-queries.md` (title, a `##` section for the editor result, one per query, and the caller rules), add it to `DOCUMENTS` in `apps/registry/src/markdown.ts` and the four types to `RULES` in `content.ts`; add the `registry.defs` row and correct the count in `docs/reuse.md`, and list the document in `README.md`; verify the content and site tests pass, with a test that the document and a query page are served

## 2. Package code and tests

- [x] 2.1 Add `isEditorResultConsistent` in `packages/lexicons/src/registry.ts` (generated types imported by module path), export it, with tests of accepted and refused results (hidden with `name`, hidden with `active`, active without `active`, active with `reason`, unknown extra field accepted); verify they pass
- [x] 2.2 Add `scripts/vectors/registry-editors.mjs`, generate `packages/lexicons/vectors/registry-editors/cases.json`, and add a test that runs every case through the validators and the rule; verify `node scripts/generate-vectors.mjs --check` and the test pass
- [x] 2.3 Add a test with a mock HTTP server and `Client` of `@atproto/lex` that completes all three queries with the generated types: server parses parameters with `$params` and validates its output, one result per address in order, search returns active only, history pages with a cursor, `EditorNotAvailable` for a hidden editor, and 51 addresses or a wrong `limit` get an error response; verify it passes
- [x] 2.4 Make `scripts/write-consumer.mjs` handle queries and definition-only Lexicons (design.md), and add the queries and the rule function to `packages/lexicons/README.md` with a self-contained `ts` example; verify `bash scripts/test-install.sh` passes

## 3. Release

- [x] 3.1 In `CHANGELOG.md`, record the four types by full name, the export, the vectors and the document, and move `Unreleased` under `## 0.2.0 - <date>`, keeping an empty `## Unreleased`; run `corepack pnpm run release 0.2.0`; verify the version is 0.2.0, `lexicons-released/` equals `lexicons/` and `dist/` holds the new files
- [x] 3.2 Run `bash scripts/validate.sh` and verify every check passes
