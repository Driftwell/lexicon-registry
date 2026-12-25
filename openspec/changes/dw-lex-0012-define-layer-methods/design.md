# Design

## Context

See proposal.md. Already present: `layer.defs` (`itemRef`, `proposedGrant`, `signature`), the records and checks of `src/layer-records.ts` (`grantTerms`, `isProtectedType`, `isHistoryRecord`, `isSuggestion`), `recordCid`, `isItemUri`, `OWNER_PERMISSIONS`. `layer-records.md` leaves the patch field function and the signature encoding to this change. Validators accept unknown fields. `scripts/write-consumer.mjs` handles `query` but not `procedure`.

## Goals / Non-Goals

**Goals:** a contract two implementers read the same way; pure functions without network or storage.

**Non-Goals:** a layer server; `getSignedCopy`, `notify`, `getFile`, `uploadFile`, `confirmMove`; publishing.

## Decisions

All can change until DW-LEX-0020.

### Lexicons

- `getItem`: params `owner`, `uri` (format `uri`). Output required `uri`, `cid`, `record` (`unknown`), `copy` (`knownValues`).
- `listShared`: output `items` (open union of `#sharedItem {uri, collection, cid}` (the item's type; a field named `type` is a reserved word in some languages and the lint warns about it), `#deletedItem {uri}`, `#unsharedItem {uri}`), required `cursor`, required boolean `more`, optional `reset`. A union keeps CIDs and types out of removals by shape. `more` is needed because the cursor is always returned. `reset` is an addition: without it a caller that sends a cursor of an old server misses removals. Alternative: another error name, rejected as the task fixes the names.
- `requestChange`: one flat input object, as in the spec's example, with `operation` as `knownValues`. Per-operation shape is a rule function (`checkChangeRequest`, closed field lists, also inside `grant` and `sig`), as for the records. Alternative: a union per operation, rejected because it nests the spec's request. `record` is `unknown`; `patch` `maxLength` 1048576; `message` as in `layer.suggestion`. Output `status`, optional `uri`, `cid`.
- `getRequest`: output `status`, optional `uri`, `cid`, `reason`. `reason` is a token (`knownValues` `ownerRejected`, `itemChanged`, `itemDeleted`, `notAllowed`, `invalid`), never free text. Stored outcomes have no reason, so it may be missing. No record changes.
- `listGrants`: output `grants` (`#grant {uri, collections?, items?, access, operations, copy, fields?, expiresAt?}`), `permissions` (names, `knownValues` the three inbox ones; on every page), optional `cursor` (absent at the end).
- Every description states the authentication; `requestChange` says a delete is final and describes `currentCid`, which a Lexicon cannot declare.

### Which version the CID names

`cid` in answers: the version the request gave (`create`, `update`, accepted). `delete`: none. `share`: the item's current CID in `requestChange` when accepted, none in `getRequest`.

### Order of checks in requestChange

Shape (`InvalidRequest`), authentication, `AccountUnavailable`, repeat of `requestId`, grant (`ItemNotFound` / `ChangeNotAllowed`), `StaleBase`, apply patch and `resultCid` (`InvalidRequest`), Lexicon (`InvalidRecord`, also a changed `$type`), files (`FileNotFound`), signature (`InvalidRequest`). `InvalidRequest` is the standard XRPC error for a bad request and is not declared.

`getRequest` answers `ItemNotFound` for an unknown ID, as the task lists no other name for it.

### Repeats

`compareRequests(stored, repeated)` works on the facts that history or a suggestion keeps: operation, item or collection, `baseCid`, `resultCid`; for `share` item, audience, copy (missing = `cached`), expiry (as text). `message` and `sig` do not count. A layer MUST keep the computed `resultCid` in the suggestion of a held `create` or `update`, also when the request had none, and after the outcome. A held request has a suggestion, so its first answer was `pending`; others were `accepted`: a repeat gets the first answer from what is kept, also after a move. The exception is the `cid` of an accepted `share`: history keeps none, so the repeat may leave it out (no new stored field). For `create` the layer recomputes the CID from `record`. For `update` it compares `resultCid` when the repeat carries one, or computes it from the repeated patch while the base is still current. `resultCid` is therefore allowed without `sig` (callers SHOULD send it), and required with it.

### Patch

`src/json-patch.ts`: `writePatch`, `readPatch`, `applyPatch`, `patchAllowedByFields`. Own implementation: it must refuse duplicate keys in the text (a small scanner beside `JSON.parse`), `__proto__` segments, and growth without limit (at most 10,000 operations and 8 MiB of result, checked while applying, because `copy` can double a value each time; all `copy` operations together at most 8 MiB, or a patch could copy and remove a large value thousands of times; at most 257 levels). No new dependency. Field cover is by whole pointer segments; adding or removing an array entry (also by `move` or `copy`) needs the array covered; `test` changes nothing and does not count.

### StaleBase

`readCurrentCid(error)` returns the CID when the error is `StaleBase` and the body of the XRPC error (`XrpcResponseError.body` of `@atproto/lex`) holds a valid `currentCid`; else `undefined`. A proxy may drop the field, so the document names `getItem` as the fallback.

### Signature

`src/change-signature.ts`: `changeSummary`, `changeSummaryFromHistory`, `changeSummaryBytes`, `signChange`, `verifyChange`. The type name is `<namespace>.layer.defs#changeSummary`, built from the generated `$nsid`; it is not a Lexicon definition, since it is never sent. CIDs are strings, as in the request and history, not CBOR links. `grant` is the object exactly as sent. Encoding is that of `recordCid`; ECDSA with SHA-256, compact, low S, with `@atproto/crypto`, for `did:key` P-256 or K-256. `owner` of a history record is the DID of its item address; a `create` summary takes `collection` from it. `verifyChange` checks the mathematics only; whether the key was the author's is checked with `findDeclaredKey`.

### Tests

The in-memory model and mock server live in `test/`, not in the package. Vectors come from `scripts/vectors/change-requests.mjs`, signed and encoded with `@atproto/crypto` and `@atproto/lex-cbor` directly, with keys from public phrases.

## Risks / Trade-offs

- An unsigned `update` without `resultCid`, repeated after its base version is gone (it was saved, or the item changed or was deleted), cannot be compared: a different patch with the same ID and `baseCid` gets the first answer and is not applied. → Document it, have callers send `resultCid`. Keeping a digest of the patch was rejected: it is not a field history may hold.
- A signer must apply the patch exactly as the layer does. → The package offers both, and vectors fix the result.
- A `getRequest` reason may be lost after a move. → It is optional.

## Migration Plan

Additive only; release 0.7.0.
