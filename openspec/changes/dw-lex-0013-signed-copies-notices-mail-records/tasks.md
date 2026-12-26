# Tasks

## 1. Dependencies

- [x] 1.1 Add `@atproto/repo` 0.13.0 and `@did-plc/lib` 1.0.0 to the package and root, and `@ipld/dag-cbor` and `multiformats` (versions already locked) to the root; set the package `engines` to `>=22.18`; import the two libraries from a source file of the package and verify `corepack pnpm run build` and `bash scripts/test-install.sh` pass

## 2. Signed copies

- [x] 2.1 Add `signedCopy` to `layer.defs` (widen the `signature` description) and `layer/getSignedCopy.json`, with `status.json`, valid and invalid examples (the completed spec example among them), `reuse.md` rows, a first `docs/signed-copies.md` and its registry `DOCUMENTS` and `RULES` entries; verify with `bash scripts/checks.sh` up to the tests
- [x] 2.2 Add `recordBytes` and `src/signed-copy.ts` (`checkSignedCopy`, `signCopy`, `verifySignedCopy`), exported; verify with tests of every reason, both curves, a record with a link and bytes, and a declaration without `service`
- [x] 2.3 Write the exact signing steps in `docs/signed-copies.md`, add `scripts/vectors/signed-copy.mjs` (spec example, known key, copy, bytes, signature; altered field, wrong key, wrong `cid`, wrong owner, key outside its period) and a test that runs them against the package; verify with `node scripts/generate-vectors.mjs --check`
- [x] 2.4 Write `scripts/verify-signed-copy.mjs` from `docs/signed-copies.md` alone, without reading or importing the package (a fresh subagent given only the document and the vector files, if available); add it to `checks.sh`; verify it passes and fails on an edited signature

## 3. Copy bundles

- [x] 3.1 Add `copyBundle` and its parts to `layer.defs`, with examples; verify with `test/examples.test.ts`
- [x] 3.2 Add `src/copy-bundle.ts` (`verifyCopyBundle`), exported; extend the generator with the bundles: `did:plc`, account key changed later, `did:web`, declaration without `service`, no identity data, broken proof, changed log; verify with tests of each expected status, and also a missing block, another repository's proof and a log of another DID
- [x] 3.3 Document the bundle, its file format, the check, what stays unproven and that identity data SHOULD be added later; verify against the `copy-bundles` spec

## 4. getSignedCopy and notify

- [x] 4.1 Add `layer/notify.json` (description: no content) with status, examples, `reuse.md` row and `RULES` entry; move the service token check into an internal helper and add `src/notify.ts`; verify with tests of the form, the declaration cases and every token refusal, and that the move and connect tests still pass
- [x] 4.2 Add `scripts/vectors/notify.mjs` for the `iss` and other token cases and the request forms, with a test; verify with `generate-vectors --check`
- [x] 4.3 Add a mock server and client in `test/` that complete `getSignedCopy` (delivered, `CopyNotAllowed`, `ItemNotFound`, `AccountUnavailable`) and `notify` (accept, repeat, no layer, invalid declaration); verify the tests pass
- [x] 4.4 Document both methods (auth, errors, order of checks, scope, retries, repeats) and update `docs/layer-methods.md` (where the other methods are) and `docs/entity-uri.md` (link for `layer.defs`); verify with the registry tests

## 5. Mail records

- [x] 5.1 Add `message.json`, `mail/sent.json`, `mail/state.json` with status (`stage-5`), examples, `reuse.md` rows, `docs/mail-records.md`, `DOCUMENTS` and `RULES` entries; fix lint warnings or add a reasoned exception; verify with the status, lint and example checks
- [x] 5.2 Add `src/mail.ts` and the `never-shared` result of `checkChangeRequest`; verify with tests of the limits, unknown fields, newest state, share refusal, connect acceptance of both types and that a grant on messages does not cover them
- [x] 5.3 Add `vectors/mail/` (generator where a CID is needed) with each case valid or invalid and its reason: To only, To and Cc, Bcc only, reply, each limit reached and passed, handle, `bcc` field, send record with and without `messageUri`, state; verify with a vector test
- [x] 5.4 Complete `docs/mail-records.md` (fields, limits, final messages, send flow, never shared) and the `ChangeNotAllowed` rule in `docs/layer-methods.md`; verify against the `mail-records` spec

## 6. Release

- [x] 6.1 Describe the functions in the package README (each `ts` block runs alone) and the new documents in the root README; verify with `bash scripts/test-install.sh`
- [x] 6.2 Add the changelog entries (types, exports, vectors, documents, dependencies, Node.js minimum, `never-shared`) under `## 0.10.0` and run `corepack pnpm run release 0.10.0`; verify `dist/` and `lexicons-released/`
- [x] 6.3 Run `corepack pnpm run format`, then verify `bash scripts/validate.sh` passes

## Verification fixes

- [x] V.1 Make the declaration check of `verifySignedCopy`, `docs/signed-copies.md` and `scripts/verify-signed-copy.mjs` agree: preferably the package ignores `service` and `updatedAt`, as the document says, and the document and second checker state the limit of 1000 `keys` (or the package drops it); add vectors for an invalid `service`, an invalid `updatedAt` and too many keys; verify with `generate-vectors --check`, the second checker and `bash scripts/test-install.sh`
- [x] V.2 State in `docs/signed-copies.md` that a `uri` which is no URI or is longer than 3072 characters is `malformed` (with the exact URI rule), make the second checker do the same and add vectors for both; verify with `generate-vectors --check` and the second checker
- [x] V.3 State in the `owner` check of `docs/signed-copies.md` that `uri` must be in the normal form of `docs/entity-uri.md`, make the second checker apply those rules and add vectors (another DID method, uppercase `did:plc`, an IP address as `did:web`, uppercase type domain); verify with `generate-vectors --check` and the second checker
- [x] V.4 Close the other differences found by comparing the package with the second checker on many inputs (field forms, `$type`, links, blobs, data model limits, datetimes, `sig` members): state the rules in `docs/signed-copies.md`, make `recordCid` refuse URL-safe `$bytes`, add vectors and a changelog line; verify with `generate-vectors --check`, the second checker and `bash scripts/validate.sh`
- [x] V.5 Make `recordCid`, and so the signed copy checks, refuse a `$bytes` with incomplete padding (such as `AA=`), as `docs/signed-copies.md` says; add a vector and a changelog line; verify with `generate-vectors --check`, the second checker and tests of `recordCid`
- [x] V.6 Make the package and `docs/signed-copies.md` agree on an object with equal `/` and `bytes` members (read it as a map, or state in the document that it is refused and make the second checker do so); add a vector; verify with `generate-vectors --check` and the second checker
- [x] V.7 Make the package and the second checker give the same reason for a `sig.value` that is not text or holds a lone surrogate, state it in `docs/signed-copies.md` and add vectors; verify with `generate-vectors --check`, the second checker and `bash scripts/validate.sh`
- [ ] V.8 Make `checkMessage`, `checkSendRecord`, `checkMessageState` and `checkNoticeRequest` return `malformed`, and never throw, when a text field holds an object that the library takes for a link (`{"/":1,"bytes":1}`, also with other members such as `toString`); verify with tests of every text field of the four inputs, including nested ones, and vectors in `vectors/mail/` and `vectors/notify/`, then `generate-vectors --check` and `bash scripts/validate.sh`
