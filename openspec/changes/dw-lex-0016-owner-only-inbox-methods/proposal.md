# Proposal

**Task:** DW-LEX-0016 — Define the owner-only inbox methods and their records: notices, requests, senders and received copies (stage 5)

## Why

A mail app has to read what arrived, accept or block senders and delete received messages. The spec lets apps ask for owner-only methods for this, and `/connect` already has the three permissions, but no method or record is defined.

## What Changes

All names are under `org.example.layer.` (group `stage-5`).

- Queries `listNotices`, `listReceivedCopies`, `getReceivedCopy`, `listSenders`, `getSenderRule` (permission `inboxRead`).
- Procedures `setSender`, `setSenderRule` (`inboxManage`) and `deleteReceivedCopy` (`inboxDelete`, final).
- Private records `receivedCopy`, `deletedMarker`, `notice`, `senderDecision`, `senderRule`, added to the protected types.
- Rule functions in the types package: who may call what, which record types an approval covers, where a notice goes, and checks that notices and markers hold no content.
- `docs/inbox.md`, examples, vectors in `vectors/inbox/`, a mock server and client, and package release 0.12.0.

Choices made where the task leaves one open (all can change until DW-LEX-0023):

- The types of an approval are those of the app's active `collections` grants. The connect request does not change.
- The record type filter is on `listNotices` and `listReceivedCopies` only, because a sender has no record type.
- "Someone the owner sent or shared something with" is kept as an `accepted` sender decision, written at the first share, so it is exported.
- Declining hides the waiting requests; blocking also stores nothing new from that sender.
- A vouched sender is one for whom `vouch.getPaths`, with the owner as viewer, finds a path.
- A received copy's time of receipt is `bundle.receivedAt`, not a second field.

## Capabilities

### New Capabilities
- `inbox-access`: who may call the inbox methods, the three permissions and the record types an approval covers.
- `inbox-reading`: listing notices and received copies and reading one copy.
- `inbox-senders`: sender decisions, the sender rule, where a notice goes and what accepting does.
- `received-copies`: the stored copy, its address, final deletion and the deleted marker.

### Modified Capabilities

None. `layer-grants` already requires every record type under `layer` to be protected, and `connect-request` already has the three permissions.

## Impact

- `lexicons/`, `status.json`, `packages/lexicons` (new `src/inbox.ts`, `PROTECTED_TYPES`, examples, vectors, tests, `dist/`), `lexicons-released/`.
- `docs/inbox.md`, `docs/connect.md`, `docs/layer-records.md`, `docs/layer-methods.md`, `docs/move.md`, READMEs, `CHANGELOG.md`, the registry site's document and rules lists.
- Consumers: `isProtectedType` now also refuses the five new record types. No existing schema changes.
