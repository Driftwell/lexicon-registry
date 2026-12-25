# Design

## Context

See proposal.md. Reused: `layer.defs` (`itemRef`, `signature`), `recordCid`, `findDeclaredKey`, `parseEntityUri`, `parseServiceRef`, `layerEndpoint`, the JWT helpers of `jwt.ts`, the token check of `move.ts`, `isRequestId`, `grantTerms`. Vectors are generated, deterministic and renamed by `set-namespace`. The registry site lists documents and a rules place per type, and its tests fail without them. DW-LEX-0023 publishes these types; `layer.defs` is published earlier with stage 4, so its new definitions can only be extended later.

## Goals / Non-Goals

**Goals:** a byte-exact format that a second implementation reproduces; pure functions without network or storage.

**Non-Goals:** servers or apps; inbox methods and records; a published type for the signed bytes.

## Decisions

The choices here can change until DW-LEX-0023. Those not fixed by the task are listed in the documents.

### Lexicons
- `signedCopy`: `record` is `unknown`, `sig` refs the existing `#signature` (its description is widened).
- `copyBundle`: `copy` (#signedCopy), `receivedAt`, `declaration` (`record`, `proof` bytes up to 1 MiB, `fetchedAt`), optional `identity` (`fetchedAt`, and `operations`: array of `unknown`, at most 1000, or `document`: `unknown`). The file format is simply its JSON form, so bytes are `$bytes`. Alternative: an own file format, rejected.
- `getSignedCopy`: output schema is a ref to `#signedCopy`. A non-`entity://` `uri` is `InvalidRequest`.
- `notify`: `owner` in the query, the rest in the input, no output. The field for the type is `collection`, as in `listShared`, because a field named `type` is a lint warning and a reserved word in some languages.
- `message`, `mail.sent`, `mail.state`: records with `tid` keys. `role` and `state` are `knownValues`.

### Signed bytes
Every member present except `sig`, also `$type` and unknown later fields, so nothing can be added unnoticed. No extra domain tag: a copy's required fields cannot be confused with the change summary. The encoding is that of `recordCid`; `record-cid.ts` gets an internal `recordBytes` so both use one conversion. `deliveredAt` is the time of signing; two calls may give two copies.

### Check functions and results
- `checkSignedCopy` (form, address owner, CID), `signCopy`, `verifySignedCopy(copy, declaration)`; reasons in this order: `malformed`, `owner`, `cid`, `declaration`, `unknown-key`, `key-not-valid`, `signature`.
- `verifyCopyBundle(json)` gives `status` `verified`, `account-not-checked` or `invalid` (with `reason`), and `accountKey` `current`, `earlier`, `as-seen` or `not-checked`. A single boolean was rejected: it would call an unchecked key valid or false. Identity data of the wrong kind for the DID method counts as missing.
- `checkNoticeRequest`, `checkNoticeToken`, `findNoticeTarget` (`send`, `no-layer`, `invalid`), `NOTICE_SCOPE`, `NOTICE_LIMITS`. The token check of `move.ts` moves into a shared internal helper; its behavior and reasons stay.
- `checkMessage`, `checkSendRecord` (`valid`, `malformed`, `too-many-recipients`; `checkMessage` also `unknown-field`, with a closed field list at every level, for writers only: readers ignore unknown fields), `checkMessageState`, `latestStates` (per message address; equal times: the later in the list), `NEVER_SHARED_TYPES`. `checkMessage` also refuses `to` plus `cc` over 50.
- `checkChangeRequest` gets the result `never-shared` for a share of those types, answered with `ChangeNotAllowed`. Alternative: document only, rejected because a layer would leak Bcc names after one careless confirmation. These types are not protected types.

### Repository proof and PLC log
- `@atproto/repo` 0.13.0 (CAR reading with block hash checks, MST lookup, commit signature). Its `verifyProofs` is not used alone, because inclusion must also be checked without a key.
- `@did-plc/lib` 1.0.0 `validateOperationLog`, then the `atproto` key of each operation. The input is the directory's `/log` (nullified operations are not in it, so their keys do not count). Alternative: own verifier, rejected: it is security code that the directory's library already has. Both are already in the lockfile through `@atproto/dev-env`. `@did-plc/lib` needs Node.js 22.18, so the package's `engines` rises to `>=22.18`.

### Vectors and the second check
`scripts/vectors/signed-copy.mjs` builds identities from fixed phrases, PLC operations, MST, a commit with a fixed `rev` (`Repo.create` would use the clock) and the proof with the `getRecords` function of `@atproto/repo`, which a PDS uses. `scripts/verify-signed-copy.mjs` checks the signed copy vectors with `@ipld/dag-cbor`, `multiformats` and `node:crypto` only; `checks.sh` runs it. It is written from the document alone.

### Documents
`docs/signed-copies.md` (copy, bundle, `getSignedCopy`, `notify`) and `docs/mail-records.md` (records and the send flow: send record, `create`, one `share` with `delivered` per recipient). Notices are kept with signed copies, as in the spec's section.

## Risks / Trade-offs

- A former account or layer key holder can forge older-looking evidence → report `earlier`, state the limits in the document.
- New dependencies may break the consumer install test (`skipLibCheck: false`) or clash in versions → first task proves it; if a library's types fail there, keep its types out of the exported declarations.
- `did:web` evidence has no history → reported as `as-seen`.
- `layer.defs` additions are frozen once published → required fields are only those useless to leave out.

## Migration Plan

Additive; release 0.10.0. The only change for consumers is the Node.js minimum, the dependencies, and a new result of `checkChangeRequest`.
