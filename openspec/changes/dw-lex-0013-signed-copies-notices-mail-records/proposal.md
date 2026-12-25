# Proposal

DW-LEX-0013: Define signed copies, notices and mail records: getSignedCopy, notify, message, send record and message state (stage 5)

## Why

Mail needs a message type, permanent signed copies that can be checked after the sender's layer is gone, and notices between layer servers. The layer server and mail projects, and DW-LEX-0016 (inbox), build on these contracts.

## What Changes

All types are in group `stage-5` (`layer.defs` stays in `stage-4`; it only gains definitions).

- `layer.defs#signedCopy` and `#copyBundle`, the exact signing format and the bundle file format in `docs/signed-copies.md`, with rule functions that sign and verify, a bundle also offline.
- The query `layer.getSignedCopy`, with `ItemNotFound`, `AccountUnavailable` and `CopyNotAllowed`.
- The procedure `layer.notify` with `noticeId`, its service token from the sender's account, and the rules of senders and receivers.
- The private records `message`, `mail.sent` and `mail.state`, with rule functions and `docs/mail-records.md`.
- A share request for a `mail.sent` or `mail.state` item is refused (they are never shared).
- Vectors in `vectors/signed-copy/`, `vectors/notify/` and `vectors/mail/`, and a second, independent check of the signed copy vectors.
- Package release 0.10.0. It gains the dependencies `@atproto/repo` and `@did-plc/lib`, and needs Node.js 22.18 or later (was 22).

Out of scope: inbox methods and records (DW-LEX-0016), a layer server or mail app, publishing (DW-LEX-0023).

## Capabilities

### New Capabilities

- `signed-copies`: the signed copy, its signature and checks, and `getSignedCopy`.
- `copy-bundles`: the offline container of a signed copy with its evidence.
- `copy-notices`: `notify`, its token and its retry and repeat rules.
- `mail-records`: message, send record and message state.

### Modified Capabilities

None. Existing requirements stay as they are.

## Impact

- `lexicons/` (five new files, `layer.defs`, `status.json`), `packages/lexicons/` (sources, tests, examples, vectors, `dist/`, `engines`, dependencies), `scripts/`, `docs/`, `apps/registry/src/` (document list), `CHANGELOG.md`, `lexicons-released/`.
- Consumers of the package get new dependencies and a slightly higher Node.js minimum.
