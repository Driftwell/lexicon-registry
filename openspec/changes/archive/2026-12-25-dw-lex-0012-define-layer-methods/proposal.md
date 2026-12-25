# Proposal: DW-LEX-0012 — Define the stage 4 layer methods: getItem, listShared, requestChange, getRequest and listGrants

## Why

Layer servers of different providers, and the services that use them, need one contract for reading shared items and asking for changes (spec, "API" and "Change requests"). The records of stage 4 exist (DW-LEX-0011); the methods that move data between parties do not.

## What Changes

- Five Lexicons in group `stage-4`: `layer.getItem`, `layer.listShared`, `layer.getRequest`, `layer.listGrants` (queries) and `layer.requestChange` (procedure), all with service authentication and an `owner` parameter.
- Rule functions for what a schema cannot hold: the shape of a change request by operation, the `requestId` form, repeats of a request, JSON Patch as text (write, read, apply, field limits), the current CID of a `StaleBase` error, and the signed change summary (build, sign, verify, rebuild from history).
- Vectors in `packages/lexicons/vectors/change-requests/`, examples, and tests with a small in-memory model and a mock server and client.
- `docs/layer-methods.md`, shown by the registry site.
- Release 0.7.0 of the package. Nothing is published to the network.

No published type or path changes. Existing Lexicons are not changed.

## Capabilities

### New Capabilities
- `layer-item-reads`: reading a granted item and listing what is shared with the caller, with changes since a cursor.
- `change-requests`: submitting a change request, its errors and repeats, and checking what became of it.
- `change-signatures`: the signed summary of a change request and its verification from history.
- `grant-listing`: a caller's own active grants and owner-only permissions.

### Modified Capabilities
- `registry-site`: the served documents include the layer methods.

## Impact

- `lexicons/org/example/layer/` (five new files), `lexicons/status.json`, `lexicons-released/`.
- `packages/lexicons/`: new source files, exports, examples, vectors, tests, `dist/`, README, version.
- `scripts/write-consumer.mjs`: it can check the examples of queries but not of procedures.
- `scripts/vectors/`, `docs/`, `apps/registry/src/`, `CHANGELOG.md`, root `README.md`.
- No new dependency (`@atproto/crypto` and `@atproto/lex-cbor` are already used).
