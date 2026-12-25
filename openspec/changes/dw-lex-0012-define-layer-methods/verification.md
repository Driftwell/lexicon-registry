Result: FAIL

# Verification of dw-lex-0012-define-layer-methods

## Checks run

- `bash scripts/validate.sh` on a fresh clone of HEAD (8420531): passed (989 tests in 49 files, the browser tests, the `dist/` comparison and the install check).
- `openspec validate dw-lex-0012-define-layer-methods --strict`: passed.
- `node scripts/generate-vectors.mjs --check` on the same clone: passed.
- All tasks of tasks.md 1.1 to 5.4 are done. The Lexicons, functions, vectors, tests, document and release 0.7.0 are there.

## Problems

Both concern the requirement "A requestId is used once": a repeat with the same content gets the first answer.

### 1. An identical repeat of a rejected or stale `create` can get `RequestIdReused`

A `create` may be sent without `resultCid`. The layer computes it from `record`, but nothing says that it must keep it in the suggestion of a held request: `docs/layer-records.md` lists `resultCid` as optional, and `docs/layer-methods.md` only says that the layer computes it. After a rejection the record is gone. `isSuggestion` accepts such an outcome without `resultCid`, and `compareRequests` then answers `different` for the identical request.

Reproduced with the built package: a rejected `create` suggestion without `resultCid` is valid, and the identical repeat (with its computed `resultCid`) compares as `different`.

The same omission lets a *different* patch pass as a repeat of a rejected or stale held `update` (reproduced: `same`). The documented limit names only saved updates. Keeping the computed `resultCid` when a request is held closes both, with no schema change. The docstring of `compareRequests` mentions this only for a pending `update`.

### 2. The first answer of an accepted `share` cannot be rebuilt

An accepted `share` answers with the current CID of the item (design, Lexicon, document). Its history record holds no CID, and `isHistoryRecord` refuses `resultCid` for a `share`. After the item changes, the layer cannot give that CID again. `docs/layer-methods.md` says "The first answer can be rebuilt from what is kept", and design.md says the same. This is not true for this case. No new stored field is needed: state that a repeat of an accepted `share` answers with `accepted` and the address, and may leave out `cid` (the output already allows that), in the document and the spec delta.

## Notes, no fix needed

- The mock server in `test/layer-methods.test.ts` covers the contract only as far as its calls need. Behaviour of a real layer (cursor changes, expiry, order of checks) is stated in the specs and document and is out of scope.
- The limit for a saved `update` sent without `resultCid` is documented and allowed by the spec delta ("Update that cannot be recomputed").
