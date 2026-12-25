Result: PASS

# Verification of dw-lex-0012-define-layer-methods

Second verification, of HEAD 43c16a4, after tasks 6.1 and 6.2.

## Checks run

- `bash scripts/validate.sh` on a fresh clone of HEAD: passed (994 tests in 49 files, 16 browser tests and the other checks).
- `node scripts/generate-vectors.mjs --check` on the same clone: passed.
- `openspec validate dw-lex-0012-define-layer-methods --strict`: passed.
- All tasks of tasks.md, 1.1 to 6.2, are done.

## The two earlier problems

- **Held requests without `resultCid` (6.1):** fixed. The obligation to keep the computed `resultCid` is in `docs/layer-methods.md`, `docs/layer-records.md`, the docstring of `compareRequests`, design.md and the spec delta. Tests cover rejected and stale `create` and `update`. `isSuggestion` still accepts a suggestion without it, so it is an obligation of the layer that the package does not check.
- **Repeat of an accepted `share` (6.2):** fixed in the document, design.md and the spec delta, with a test.

## Notes, not blocking

1. **A repeat whose patch no longer applies.** An `update` repeated with the same `requestId`, `item` and `baseCid`, with a different patch that cannot be applied, and without `resultCid`, has no CID to compare. `compareRequests` answers `same` (checked with the built package), also while `baseCid` is still current. The documented limit names only a base version that is gone, and the documents do not say what a layer answers here. Nothing is applied either way. One sentence in "Request IDs and repeats" would settle it, for example that such a repeat gets `RequestIdReused`.
2. **Stale `update` first sent without `resultCid`.** A different patch without `resultCid` gets the first answer and is not applied. This is the documented limit and the spec delta allows it. Requiring `resultCid` on every `update` would close it, a schema change that is possible until publication.
3. **`cid` in the `requestChange` Lexicon.** Its description says that an accepted `share` gives the current CID of the item, and does not say that a repeat may leave it out. The output schema allows that.
