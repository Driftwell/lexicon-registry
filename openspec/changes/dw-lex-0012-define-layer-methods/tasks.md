# Tasks

## 1. Lexicons

- [x] 1.1 Add `layer.getItem`, `layer.listShared`, `layer.getRequest` and `layer.listGrants` under `lexicons/org/example/layer/` with descriptions, limits and errors of the specs and design, and their `lexicons/status.json` entries (`stage-4`, `ready`); verify with `node scripts/check-status.mjs`, `node scripts/lint-lexicons.mjs` and `corepack pnpm run build`
- [x] 1.2 Add `layer.requestChange` the same way; verify with the same three commands
- [x] 1.3 Add valid and invalid examples (`params`, `input`, `output`, `error`) for the five methods, each operation included, with the spec's change request with its patch as text, and a share asking for `write` and one with several audiences as invalid; verify with `test/examples.test.ts`
- [x] 1.4 Make `scripts/write-consumer.mjs` check procedures (`params`, `input`, `output`, `error`) as it does queries; verify with `bash scripts/test-install.sh`

## 2. Patch and request rules

- [x] 2.1 Add `packages/lexicons/src/json-patch.ts` (`writePatch`, `readPatch`, `applyPatch`, `patchAllowedByFields`), exported; verify with `test/json-patch.test.ts`: every operation, escapes, plain values, duplicate keys, `__proto__`, both limits, size over 1 MiB, field cover including `move`, `copy` and array shifts
- [x] 2.2 Add `packages/lexicons/src/change-requests.ts` (`isRequestId`, `checkChangeRequest`, `compareRequests`, `readCurrentCid`), exported; verify with `test/change-requests.test.ts`: fields of each operation, a share with `items`, `operations`, `fields`, `write` or several audiences refused, protected types, each repeat case of the spec delta, and `currentCid` present and absent

## 3. Signature and vectors

- [x] 3.1 Add `packages/lexicons/src/change-signature.ts` (summary, from history, bytes, sign, verify), exported; verify with `test/change-signature.test.ts` for each operation, both curves, and each altered value
- [x] 3.2 Add `scripts/vectors/change-requests.mjs` and generate `vectors/change-requests/`: a patch with record before, after and both CIDs; one signed summary with history record per operation; wrong `resultCid`, other `owner`, changed item; request-shape cases per operation; verify with `test/change-vectors.test.ts` (each valid one verifies from the history record alone) and `node scripts/generate-vectors.mjs --check`

## 4. Flows

- [x] 4.1 Add `test/change-model.test.ts`: a small in-memory model creates, changes and deletes an item with a unique text, directly and through a suggestion; verify that no history record, outcome or draft link holds the text, all pass `isHistoryRecord`, `isSuggestion` and `isPublication`, and signatures verify
- [x] 4.2 Add `test/layer-methods.test.ts`: a mock server and the `@atproto/lex` client with the generated types complete one call per method and per operation, one per declared error of each method, and `InvalidRequest`; verify that `readCurrentCid` reads the CID from the real client error, a `listShared` removed and deleted entry carry the address only, and `listGrants` shows only the caller's own

## 5. Documents and release

- [x] 5.1 Write `docs/layer-methods.md`: authentication, each method, the `requestChange` operations and order of checks, errors by method, patch as text and how it differs from the spec's example, `StaleBase` and the `getItem` fallback, `requestId` and repeats with their limit, the signed summary and its cost, what is not revealed, vectors; verify it against the specs, design.md and exported names
- [x] 5.2 Add `layer-methods` to `DOCUMENTS` and the five types to `RULES` in `apps/registry/src/`, rows in `docs/reuse.md`, links from `docs/layer-records.md` (signature encoding, patch function) and the root README, and describe the functions in the package README (a `ts` block must run alone); verify with the registry tests and `bash scripts/test-install.sh`
- [x] 5.3 Add the changelog entries under `## 0.7.0`, run `corepack pnpm run release 0.7.0`; verify the package version, the new exports in `dist/` and the five files in `lexicons-released/`
- [x] 5.4 Run `corepack pnpm run format`, then verify `bash scripts/validate.sh` passes

## Verification fixes

- [x] 6.1 State that a layer MUST keep the computed `resultCid` in the suggestion of a held `create` or `update`, also when the request had none and after the outcome: in `docs/layer-methods.md`, `docs/layer-records.md`, the docstring of `compareRequests`, design.md and the change-requests spec delta; add tests that a rejected and a stale `create` and `update` sent without `resultCid` compare as `same` when repeated and as `different` with other content, with a model that stores `resultCid` this way; rebuild `dist/`
- [x] 6.2 State that a repeat of an accepted `share` answers `accepted` with the item address and may leave out `cid`, because history keeps none: correct "The first answer can be rebuilt from what is kept" in `docs/layer-methods.md` and design.md, add the scenario to the change-requests spec delta, and add a test with a history record of a `share`
