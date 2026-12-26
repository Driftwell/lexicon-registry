# Design

## Context

See proposal.md. Reused: `layer.defs#copyBundle` and `verifyCopyBundle`, `itemRef`, `grantTerms`, `parseEntityUri`, `checkServiceToken`, `isRequestId`, `acceptsChangesDuringMove`, `PROTECTED_TYPES` (a test compares it with the record Lexicons under `layer`), and the mock of `test/copy-mock.ts`. `docs/reuse.md` already has rows for all 13 names. The registry tests require a `DOCUMENTS` and `RULES` entry for new documents and types.

## Goals / Non-Goals

**Goals:** Lexicons, one document and pure rule functions that a second layer server can follow.

**Non-Goals:** a real server or app; sending, grants and changes; publishing (DW-LEX-0023); any change to the connect request or to existing schemas.

## Decisions

### Method shapes
Procedures take `owner` in the query, as `requestChange` does. All eight declare `Forbidden` (HTTP 403, as `vouch.getPaths`) and `AccountUnavailable`. Order of checks: form (`InvalidRequest`), token (`Forbidden`), account on this server and imported permission not waiting (`AccountUnavailable`), permission (`Forbidden`), move hold for procedures (`AccountUnavailable`), then the data. The token comes first, because the layer must know the caller to know whether its permission waits.

| Method | Input | Output |
| --- | --- | --- |
| `listNotices` | `folder?`, `collection?`, `cursor?`, `limit` | `notices[]` (`sender`, `event`, `uri`, `collection`, `noticeId`, `receivedAt`, `folder`), `cursor?` |
| `listReceivedCopies` | `collection?`, `cursor?`, `limit` | `copies[]` (`uri`, `sender`, `itemUri`, `collection`, `cid`, `receivedAt`), `cursor?` |
| `getReceivedCopy` | `uri` | `uri`, `bundle`; error `CopyNotFound` |
| `listSenders` | `cursor?`, `limit` | `senders[]` (`did`, `decision`, `decidedAt`), `cursor?` |
| `getSenderRule` | — | `enabled` |
| `setSender` | `did`, `decision` | `did`, `decision`, `decidedAt` |
| `setSenderRule` | `enabled` | `enabled` |
| `deleteReceivedCopy` | `uri` | `uri` |

Every procedure has an output, so no lint exception is needed.

### Records
Keys are `tid`, except `senderRule` (`literal:self`). A DID is not used as a key, because `did:web` with a port has `%`.

| Record | Fields (all required) |
| --- | --- |
| `receivedCopy` | `bundle` |
| `deletedMarker` | `uri`, `cid`, `deletedAt` |
| `notice` | `sender`, `event`, `uri`, `collection`, `noticeId`, `receivedAt`, `folder` |
| `senderDecision` | `did`, `decision`, `decidedAt` (one record per DID) |
| `senderRule` | `enabled`, `updatedAt` |

`event`, `folder` and `decision` are `knownValues`.

### Approved types
`inboxTypes(grants, owner, now)`: the `collections` of the caller's grants whose `grantTerms` give any access. Alternative: a `types` field in the `methods` entries of the connect request, rejected: it changes a format that refuses unknown fields, and the owner already approves types there.

### Known senders
The only stored sign of "known" is an `accepted` decision, which the layer also writes at the first share. Alternative: derive it from grants and history at each notice, rejected: a grant removed in the layer's own interface leaves no trace, so the sender would become a stranger again. The cost: `listSenders` shows accounts that the owner shared other types with. The spec puts known senders among what inbox apps see.

### Rule functions (`src/inbox.ts`)
`INBOX_METHODS` (method to permission), `inboxTypes`, `isReceivedCopyUri(uri, owner)`, `placeNotice({ decision, ruleOn, vouched })` (`inbox`, `requests`, `drop`; an unknown decision gives `requests`), `isListedRequest(receivedAt, decision)`, `isInboxNotice` and `isDeletedMarker` (closed field lists, as `isHistoryRecord`), and `COPY_SCOPE`, the OAuth scope with which the layer gets the owner's token for `getSignedCopy`, like `NOTICE_SCOPE`.

### Fetching and repeats
A notice has no CID. So the document says: a stored `notice` with the same sender and `noticeId` is a repeat, however old, and nothing is fetched. For a CID that the layer knows (`listShared`) a marker or stored copy means no fetch. A new notice whose version turns out to match one is discarded unstored. The layer fetches for inbox notices with `shared` or `updated`, and after an accept; `deleted` and `unshared` never remove a stored copy.

### Vectors and tests
`scripts/vectors/inbox.mjs` generates `vectors/inbox/cases.json` (rules and records) and one `receivedCopy` record with a signed bundle, built with the helpers of the signed copy generator. `test/inbox-mock.ts` is a layer server with a client over `copy-mock.ts`.

## Risks / Trade-offs

- A mail app needs a type grant on messages to see any → `docs/inbox.md` and `docs/connect.md` say that the app asks for both.
- An export saved before a deletion still holds the copy → stated in the document.
- Records are frozen once published → few required fields, open value sets.
- The protected list grows → noted in the changelog.

## Migration Plan

Additive; release 0.12.0. Nothing is published, so reverting the commit is enough.
