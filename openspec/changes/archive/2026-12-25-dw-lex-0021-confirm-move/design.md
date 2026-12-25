# Design

## Context

See proposal.md. Present: the declaration with optional `service` and `updatedAt`, `readDeclaration`, `parseServiceRef`, `isHttpsUrl`, the JWT handling of `src/connect.ts`, the procedure support of the example and install checks, and vector generators in `scripts/vectors/`. No export manifest format is defined: this change only names the three things it must carry (`moveId`, the "waiting for confirmation" mark, and it is what `manifestCid` identifies). `docs/reuse.md` already has the row of `layer.confirmMove`. The scope spelling was checked against the Permission spec: `rpc:<lxm>?aud=*`.

## Goals / Non-Goals

**Goals:** a protocol two providers implement the same way; pure functions without network or storage.

**Non-Goals:** a layer server; the export format; the owner's interface; general service authentication for the other methods; publishing (DW-LEX-0020).

## Decisions

All can change until DW-LEX-0020.

### Lexicon
One flat output object: required boolean `open`, optional `heldUntil` (datetime) and `declarationCid` (cid). A union would add `$type` to the wire form; the task's forms are `open: true` and `open: false`. The closed forms are checked by `readMoveAnswer`, which ignores unknown fields but never takes an incomplete answer as positive. `moveId`: `minLength` 22, `maxLength` 128; the alphabet is a rule (`isMoveId`). Only `AccountUnavailable` is declared; `InvalidRequest`, authentication and rate limit errors are XRPC's own.

### Package (`src/move.ts`)
- `MOVE_LIMITS` (hold 300 s), `MOVE_SCOPE`, `createMoveId`, `isMoveId`, `checkMoveRequest`, `readMoveAnswer`.
- `answerMove`: the old server's decision from what it stored (`moveId`, `manifestCid`, cancelled or cancelling, data changed, hold), the current declaration and its CID, its own service and the time. Returns the answer and the hold to store. The state vectors run against it.
- `checkMoveToken`: owner's `#atproto` key from the DID document, `ES256K`/`ES256`, then `iss`, `aud`, `lxm`, `exp`, and a caller's `remember` for `jti`, called last. It refuses other `typ` values such as `connect-request+jwt`. It shares the JWT decoding with `connect.ts` (move the helpers to an internal module). Alternative: leave tokens to each server, rejected because the authentication vectors would have nothing to run against.
- `findMoveSource(declaration, didDocument, ownService)`: `ask` (URL and audience), `recovery`, `here` (already names the caller) or `invalid`.
- `takeOverDeclaration` (new `service` and key, old keys kept and ended) and `renewDeclaration` (new `updatedAt`, always later than the present one, so the CID never repeats even with a slow clock).

### The old server freezes at the first positive answer
The task says that until a cancel is settled the old server accepts no changes. That alone would let it accept changes between a positive answer and noticing that the new server wrote the declaration, so both could accept changes. So it accepts none from the first positive answer until a cancel write succeeds. `requestChange` then answers `AccountUnavailable`, so callers try again later. Alternative: read the declaration before every change, rejected because the check and the save are not one step. Also while confirmed, any other move of the owner gets `open: false`, and another `newService` can be held only after the hold ends; a cancel write fails every earlier write.

### Order and storage
Old server: handles calls, changes and cancels of one owner one at a time; stores the hold before answering and "cancelling" before writing. It checks its stored state, then reads the declaration. An owner it does not know gets `open: false`; `AccountUnavailable` only means "cannot check now". After a failed cancel write: declaration names a confirmed new server, the move happened; names itself, write again; names neither, no late write can succeed and it stays stopped.
New server: stores the positive answer before writing. After a negative answer or error while an earlier write is unsettled, it reads the declaration first, since a slow write may have arrived. Without any successful write it changes nothing by itself; the owner may choose a recovery, with access off.

### Tests
`test/move-mock.ts`: PDS with `swapRecord` and delayed writes, old and new server built on the package functions, a clock and crash points after every stored step or message, all in one process; `test/move-flow.test.ts` runs each crash point and checks both invariants after every step. `scripts/vectors/move.mjs` writes `requests.json` (inputs, both outputs, each error), `auth.json` and `state.json`, signing with `@atproto/crypto` directly.

## Risks / Trade-offs

- A move confirmed but never written leaves the old server frozen → the owner cancels after the hold.
- A cancel needs the owner's PDS → it stays unsettled and frozen until the PDS answers.
- `swapRecord` does not protect against another app that writes back the exact earlier declaration → layer servers never do; such an app already controls the account.
- A recovery chosen while the old server still runs is outside the protocol: the old server stops when it reads that the declaration no longer names it.
- The package cannot check DNS results → `docs/move.md` requires the client to refuse private addresses.

## Migration Plan

Additive only; release 0.9.0.
