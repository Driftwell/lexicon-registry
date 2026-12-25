# Tasks

## 1. Third-party types and dependencies

- [x] 1.1 Install `at.markpub.markdown`, `site.standard.document` and `site.standard.publication` with `lex install` (`--manifest lexicons.json --lexicons third-party-lexicons`); verify the CIDs in `lexicons.json` match `docs/reuse.md` and `node scripts/check-lock.mjs` passes
- [x] 1.2 Add the exact-version dependencies of the design to `packages/lexicons/package.json` (`@atproto/crypto`, `@atproto/lex-cbor`, `spdx-license-ids`, `mdast-util-from-markdown` and the GFM extension) and the two atproto ones to the root dev dependencies; verify `corepack pnpm install` updates the lock and `--frozen-lockfile` then passes

## 2. License records and origin tags

- [x] 2.1 Write `license/statement.json`, `license/copy.json` and `content/origin.json` with descriptions and limits, and their `status.json` entries (`stage-1`, `ready`); verify `node scripts/check-status.mjs` and `node scripts/lint-lexicons.mjs` pass
- [x] 2.2 Add examples, including the two spec examples with real CIDs, subject without CID and `author` as a handle; verify the examples test passes after `corepack pnpm run build`
- [x] 2.3 Implement the license value, statement account, version match and origin rules in `packages/lexicons/src/`, with a passing and a failing test case for each; verify with `vitest run`
- [x] 2.4 Implement the article comparison rule, with tests for every scenario of "Article comparison for `modified`"; verify with `vitest run`

## 3. Editor record

- [x] 3.1 Write `layer/editor.json`, its status entry and examples (spec example, empty `collections`, wrong bundle type); verify lint and the examples test, including that the wrong MIME type is rejected
- [x] 3.2 Implement the homepage rule with passing and failing tests; verify with `vitest run`
- [x] 3.3 Write `docs/public-records.md`: rules of the four records, every added field and default choice with its date; verify it against the scenarios of `license-records`, `content-origin` and `editor-listing`

## 4. Article images

- [x] 4.1 Write `content/images.json`, its status entry (`draft`) and valid and invalid examples; verify lint and the examples test
- [x] 4.2 Implement the matching rule; test an article with a Markpub body and two images (valid as `site.standard.document`), an item without an image, an SVG blob, a code block, a reference image, an external image, a repeated and a non-`https:` `src`, and unknown entries; verify with `vitest run`
- [x] 4.3 Write `docs/images.md`; verify it covers every rule the task lists for the object

## 5. Address proof

- [x] 5.1 Write `content/addressProof.json`, its status entry (`ready`) and examples; verify lint and the examples test
- [x] 5.2 Implement reading, signing and checking; test each scenario of `address-proof`, a publication with the property passing its validator, and failing cases of each function; verify with `vitest run`
- [x] 5.3 Write `scripts/vectors/address-proof.mjs` with all the cases the task lists plus an unknown state, generate the vectors, and add a test that runs them through the check; verify `node scripts/generate-vectors.mjs --check` and `vitest run`
- [x] 5.4 Write `docs/address-proof.md` (format, signed bytes, checking, states, limits); verify it against the vectors

## 6. Package and integration

- [x] 6.1 Export the rules from `index.ts`, run `corepack pnpm run build`, and test that one rule of each module works when imported as `@driftwell/lexicons`; commit-ready `dist/` passes `node scripts/check-dist.mjs` in `checks.sh`
- [x] 6.2 Record the new types, exports and third-party Lexicons in `CHANGELOG.md` and mention the three documents in `README.md`; verify every new published path is listed
- [x] 6.3 Run `corepack pnpm run format`, then `bash scripts/validate.sh` with new files visible to git; verify it passes, including the namespace copy test
