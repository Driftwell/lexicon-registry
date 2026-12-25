# Tasks

Names are without the namespace in `namespace.json`. Run `corepack pnpm run build` before tests that import generated types.

## 1. Address

- [ ] 1.1 Add `@atproto/syntax` 0.8.0 to `packages/lexicons/package.json` and the root `devDependencies`, and update `pnpm-lock.yaml` with `corepack pnpm install`; verify `corepack pnpm install --frozen-lockfile` passes
- [ ] 1.2 Add `packages/lexicons/src/entity-uri.ts` and `item-uri.ts` (design.md) and export them from `index.ts`, with tests of every scenario in `specs/entity-address`, non-string input, formatting bad parts, and a seeded generator of many valid addresses (both DID methods, ports, key characters and lengths) that parse then format to the same text; verify they pass
- [ ] 1.3 Write `packages/lexicons/vectors/entity-uri/cases.json` and `item-uri.json`, covering each invalid form the task lists (handle, two and four parts, trailing slash, `..`, `%2F`, query, spaces, uppercase scheme, 513 characters), `did:web:a.example%3A3000`, the DID second spellings, and `entity:x` and at-URI cases; add a test that runs every case; verify it passes

## 2. Versions

- [ ] 2.1 Add `packages/lexicons/src/record-cid.ts` and export `recordCid`, with tests of every scenario in `specs/record-versions`, including `Date`, `Map`, class instances, top-level array, string, link and bytes, and JSON form against decoded form; verify they pass and `tsc -p tsconfig.json` passes
- [ ] 2.2 Add `scripts/vectors/cid.mjs`, generate `packages/lexicons/vectors/cid/cases.json` (field order, nesting, non-ASCII text, both forms of `é`, integer limits, null, link, bytes, blob, refused records), and add the independent encoder test with pinned CIDs; verify the test and `node scripts/generate-vectors.mjs --check` pass

## 3. Lexicon, document and site

- [ ] 3.1 Add `lexicons/org/example/layer/defs.json` with `itemRef`, its `status.json` entry, and examples under `packages/lexicons/examples/org.example.layer.defs/{valid,invalid}/itemRef/` (entity and at-URI; no `cid`, bad `cid`, not a URI); verify `check-status.mjs`, `lint-lexicons.mjs`, the build and the examples test pass
- [ ] 3.2 Write `docs/entity-uri.md`: address rules and normal form, `tid` default, compare as text, finding the server from the owner's declaration, no `URL` class, `itemRef` and `isItemUri`, no `entity://` in public records, the CID rules (with refused values and duplicate keys), `blob` files, and the vector formats. Add it to `DOCUMENTS` in `apps/registry/src/markdown.ts`, add `layer.defs` to `RULES` in `content.ts`, list it in `README.md`, and check the `layer.defs` row of `docs/reuse.md`; verify the content and site tests pass, with a test that the document and the type's page are served
- [ ] 3.3 Describe the new exports and vectors in `packages/lexicons/README.md`, with a self-contained `ts` example that parses an address and computes a CID; verify `bash scripts/test-install.sh` passes

## 4. Release

- [ ] 4.1 In `CHANGELOG.md`, record the type by full name, the exports, the dependency, the vectors and the document under `## 0.3.0 - <date>`, keeping an empty `## Unreleased`; run `corepack pnpm run release 0.3.0`; verify the version is 0.3.0, `lexicons-released/` equals `lexicons/` and `dist/` holds the new files
- [ ] 4.2 Run `bash scripts/validate.sh` and verify every check passes, including the copy with a second namespace
