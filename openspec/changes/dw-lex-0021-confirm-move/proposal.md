# Proposal: DW-LEX-0021 — Define confirmMove, the call between two layer servers during a planned move (stage 4)

## Why

In a planned move, access rights stay active on the new server; after a recovery they stay off until the owner confirms them. A file cannot prove which case it is, so the new server has to ask the old one. The two servers may come from different providers, so the call and the steps around it need a shared definition.

## What Changes

- New procedure `layer.confirmMove` (group `stage-4`), served by the old server and called by the new one, with the error `AccountUnavailable`.
- Rule functions: the form of a request, reading an answer (only a complete `open: true` allows a planned move), the decision of the old server and its 5-minute hold, the check of the owner's service token, finding the old server through the declaration, the declaration writes, and the OAuth scope.
- `docs/move.md` with the whole protocol, shown by the registry site; short links from `docs/layer-records.md` and `docs/layer-methods.md`.
- Generated vectors in `packages/lexicons/vectors/move/`, examples, and a mock old server, new server and PDS with crash and late-write tests.
- Release 0.9.0 of the package. Nothing is published to the network.

No published type or path changes, and no existing Lexicon changes.

## Capabilities

### New Capabilities
- `move-confirmation`: the `confirmMove` call: its input, two answers, authentication, errors and the old server's decision.
- `planned-move`: what the old and the new server do around the call: finding each other, writing the declaration, cancelling, and when access is on and changes are accepted.

### Modified Capabilities
- `registry-site`: the served documents include the move protocol.

## Impact

- `lexicons/org/example/layer/confirmMove.json`, `lexicons/status.json`, `lexicons-released/`.
- `packages/lexicons/`: `src/move.ts`, exports, examples, vectors, tests, `dist/`, README, version.
- `scripts/vectors/move.mjs`, `docs/`, `apps/registry/src/`, `CHANGELOG.md`, root `README.md`.
- No new dependency.
