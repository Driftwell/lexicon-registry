# Design

## Context

- `registry.defs` and three editor queries exist (DW-LEX-0015), with `isEditorResultConsistent`, `docs/registry-queries.md` and a vector generator.
- The generator `scripts/vectors/registry-editors.mjs` takes **every** example of `registry.defs`.
- `readDeclaration` in `layer-records.ts` checks the `service` format inline. `isHttpsUrl` is in `https.ts`.
- Checked while planning, in a scratch directory: `lex install` resolves `community.lexicon.app.profile`, `entry` and `defs`; their CIDs equal those in `docs/reuse.md`. `profile` has the key `self`, `entry` a `tid` key. Both require `name`, `links`, `createdAt`. Building code from them was not tried.
- `generate.mjs` builds from both Lexicon folders, so the package will export `community.*`. Only our JSON is copied to `dist/lexicons/`.
- `docs/reuse.md` already has rows for the record, the queries and the community types.

## Goals / Non-Goals

**Goals:** schemas, rules, the proof document, tests and release 0.8.0.

**Non-Goals:** checking proofs (fetching, handle or DID resolution), serving or indexing in `apps/registry/`, publishing (DW-LEX-0025).

## Decisions

### Record
Limits: `kind` 64, `url` 2048, `service` as in `layer.declaration`. Group `registry`, state `ready`, like the two queries.

### Rules
In `packages/lexicons/src/registry.ts`:
- `checkServiceRecord(record, account)` returns `valid` or the first failure: `malformed` (schema, or `account` is no DID), `app-account`, `app-type`, `url`, `service`. `app` must be `at://<account DID>/<one of the two types>/<record key>`; a handle as authority is refused, since it cannot be compared. The value of the record key is not checked: the task names only the types.
- A small shared function, taken out of `readDeclaration`, splits and checks `<did:plc or did:web>#<service ID>`. Both callers use it. Its existing vectors must not change.
- `isServiceResultConsistent(result)`, as in the spec.

The proof rules about DIDs need the proof context and stay in the document.

### Result shapes
`registry.defs#serviceResult` (`uri`, `status`, `active`?, `reason`?) and `#activeService` (`cid`, `record`, `appCid`, `app`, `host`, `proof`, `checkedAt`, all required). A separate object, as for editors.

`record` and `app` are `unknown`, the records as read. Alternatives: a `ref` or union to record definitions, which would drop nothing but tie the result to today's two app types; or copied fields, which the task forbids for the community types. The rule function validates both with the generated validators.

### `accountIndicators` is removed from `app`
"Do not pass on" could also mean only "do not present it as usage". Removing it is the safer reading. The result's `app` then no longer hashes to `appCid`; a caller that needs to verify reads the record from the PDS. The description says so.

### No new status
A valid record without a proof is `invalid`, because the task fixes the status values to those of editor results. `searchServices` returns only `active`, newest first seen first, as for editors.

### Proof document
`docs/service-listing.md`, sections `Service record`, `Proof`, `Search services`, `Get services`, `Rules for callers`. The shared result shape goes in a `Service result` section of `docs/registry-queries.md`, because the site maps `registry.defs` to one document.

Two clarifications beyond the task, to keep the proof sound: the `.well-known` file, too, must not redirect to another host (an open redirect could otherwise prove a listing), and a line must equal the record's address exactly, apart from surrounding white space. Checkers SHOULD refuse private network addresses.

### Vectors
New `scripts/vectors/registry-services.mjs`: examples of the record, the two queries and the two service definitions, plus rule cases and the profile record. `registry-editors.mjs` is narrowed to the editor definitions, so `registry-editors/cases.json` stays byte for byte the same.

## Risks / Trade-offs

- [A consumer checks with the schema only] → descriptions and documents name the rule functions.
- [The community Lexicons change upstream] → the lock keeps the reviewed versions.
- [Generated code of the community types fails the type check or install test] → build right after installing them (task 1.1).
- [A site or search test depends on which types exist, or on words in descriptions] → run all tests and browser tests.
