# The inbox

How a mail app reads what arrived for an owner, accepts or blocks senders and deletes received messages. These are **owner-only methods**: they work only on the inbox of the owner who approved the app. Names of our types are given without the prefix of our namespace (see `namespace.json`). The background is in [the spec](spec.md#api). The names and fields were chosen on 2026-12-24 and can change until the types are published to the network.

Sending a message and granting access are not part of these methods: an app uses [`layer.requestChange`](layer-methods.md#ask-for-a-change-layerrequestchange) and [`layer.listGrants`](layer-methods.md#list-own-grants-layerlistgrants).

The types package has a function for each rule that code can check. None of them uses the network.

## Who may call

Only an app that the owner approved on the [`/connect` page](connect.md) for the permission of the method, which also proves its own identity with its service token. The app asks for the permissions in the `methods` part of the connect request. The owner approves each one by itself, and **no permission includes another**.

| Permission | Method | Kind |
| --- | --- | --- |
| `inboxRead` | `layer.listNotices`, `layer.listReceivedCopies`, `layer.getReceivedCopy`, `layer.listSenders`, `layer.getSenderRule` | query |
| `inboxManage` | `layer.setSender`, `layer.setSenderRule` | procedure |
| `inboxDelete` | `layer.deleteReceivedCopy` | procedure |

The package exports this table as `INBOX_METHODS`. A grant on a type, whatever its access, never opens one of these methods.

Every call needs AT Protocol **service authentication**, as the [other layer methods](layer-methods.md#calls-and-authentication) do: a token whose issuer is the app, whose audience is the layer server and whose `lxm` is the method. Every call names the owner's DID in the `owner` query parameter, also the procedures.

### Order of checks

The first failure wins.

| Step | Error when it fails |
| --- | --- |
| The form of the call | `InvalidRequest` |
| A valid token | `Forbidden` |
| The owner's account is on this server, and the caller's permission does not wait for the owner's confirmation after an [import](layer-records.md#waiting-for-confirmation) | `AccountUnavailable` |
| The caller holds the permission of the method | `Forbidden` |
| For a procedure: no [confirmed move](move.md#no-changes-after-confirming) stops changes (`acceptsChangesDuringMove`) | `AccountUnavailable` |
| The data | The errors of the method |

`Forbidden` has HTTP status 403. It is the **one answer for everyone without the permission**: a caller without a token or with a bad one, another account, an app that has only a grant, and also the owner's own account calling without the permission. `InvalidRequest` is the standard XRPC error, which no method declares.

## Approved record types

A permission does not say which messages an app sees. It is limited to the **record types that the owner approved for that app**: the `collections` of the app's active grants. A grant is active when [`grantTerms`](layer-records.md#what-a-grant-allows) gives it any access, so not after it expires, and not while it waits for confirmation. `inboxTypes` gives the list.

A mail app therefore asks on `/connect` for access to messages as well as for the inbox permissions. A grant on single `items` adds no type.

Notices and copies of other types are not listed, and reading or deleting one fails:

| Call on a copy of another type | Answer |
| --- | --- |
| `getReceivedCopy` | `CopyNotFound` |
| `deleteReceivedCopy` | `Forbidden`, so that it never reports success while the copy stays |

Senders and the sender rule have no record type, so `inboxRead` shows all of them.

## Methods

| Method | Input, beside `owner` | Output | Errors beside `Forbidden` and `AccountUnavailable` |
| --- | --- | --- | --- |
| `listNotices` | `folder`, `collection`, `limit`, `cursor` | `notices`, `cursor` | |
| `listReceivedCopies` | `collection`, `limit`, `cursor` | `copies`, `cursor` | |
| `getReceivedCopy` | `uri` | `uri`, `bundle` | `CopyNotFound` |
| `listSenders` | `limit`, `cursor` | `senders`, `cursor` | |
| `getSenderRule` | | `enabled` | |
| `setSender` | body: `did`, `decision` | `did`, `decision`, `decidedAt` | |
| `setSenderRule` | body: `enabled` | `enabled` | |
| `deleteReceivedCopy` | body: `uri` | `uri` | |

`limit` is 1 to 100, and 50 when missing. A `cursor` is opaque, and there is none when nothing is left. Notices and copies come newest first by the time received, and senders by the time of the decision.

- **`listNotices`** gives one folder: `inbox` (also when `folder` is missing) or `requests`. Each entry has `sender`, `event`, `uri`, `collection`, `noticeId`, `receivedAt` and `folder`, and no content. Another `folder` is `InvalidRequest`.
- **`listReceivedCopies`** gives for each stored copy its own address (`uri`), the `sender`, the sender's item (`itemUri`), its `collection`, the `cid` of the version and `receivedAt`. No content.
- **`collection`** keeps only one record type. A type that is not approved gives an empty list.
- **`getReceivedCopy`** takes the address of a stored copy and returns it with its whole [copy bundle](signed-copies.md#copy-bundle), which the app can check offline with `verifyCopyBundle`.
- **`setSender`** takes `accepted`, `declined` or `blocked`. Another value is `InvalidRequest`, which the schema cannot say.

The `uri` of `getReceivedCopy` and `deleteReceivedCopy` MUST be `entity://<owner>/<namespace>.layer.receivedCopy/<key>`, with the same owner as the `owner` parameter (`isReceivedCopyUri`). Anything else is `InvalidRequest`.

## Records

The layer keeps the inbox in five private records, so that all of it is in every export and survives a change of server. Each has a `tid` key, except `senderRule` with the key `self`. They are [protected types](layer-records.md#protected-types): no grant, connect request or change request may name one.

| Record | Fields, all required | Content |
| --- | --- | --- |
| `layer.receivedCopy` | `bundle` | One received version of an item, as a [copy bundle](signed-copies.md#copy-bundle). The time of receipt is `bundle.receivedAt` |
| `layer.deletedMarker` | `uri`, `cid`, `deletedAt` | A deleted version: the sender's item address, its CID and the time |
| `layer.notice` | `sender`, `event`, `uri`, `collection`, `noticeId`, `receivedAt`, `folder` | A notice and where it was put: `inbox` or `requests` |
| `layer.senderDecision` | `did`, `decision`, `decidedAt` | The decision about one sender, at most one record for each DID |
| `layer.senderRule` | `enabled`, `updatedAt` | The sender rule. Without the record it is off |

A `notice` and a `deletedMarker` hold **no content**. The schemas accept unknown fields, so whoever writes or imports one MUST check it with `isInboxNotice` or `isDeletedMarker`. Each holds the closed list of the fields above, plus `$type` with the name of its own type. `isInboxNotice` also checks that `uri` is an item of the `sender`, of the type `collection`, and the form of `noticeId`.

## Known senders

A **known sender** is someone the owner accepted, or someone the owner sent or shared something with. All others go to the requests list, unless the sender rule lets them in. **The layer decides, not the app.**

"Sent or shared something with" is kept as a decision: when the owner **first** sends or shares an item with an account that has no decision, the layer records it as `accepted`. It then does with their waiting notices what it does [on an accept](#accepting-a-stranger). It never replaces a decision, so a blocked account that the owner shares with stays blocked. This way it is exported, and removing a grant does not make someone a stranger again. So `listSenders` also shows accounts that the owner shared other things with, such as tasks. Approving an app on `/connect` records nothing.

### Where a notice goes

`placeNotice` takes the decision about the sender, whether the rule is on and whether the sender is vouched for.

| Decision | The notice |
| --- | --- |
| `accepted` | Inbox |
| `declined` | Requests |
| `blocked` | Not stored. The sender's call succeeds as for anyone |
| Another value | Requests |
| None, the rule is on and the sender is vouched for | Inbox |
| None, otherwise | Requests |

A sender is **vouched for by a trusted contact** when [`vouch.getPaths`](vouches.md#paths), with the owner as viewer, finds a path. That includes the owner's own vouch. If the layer cannot ask, for example while the vouch index is not ready, the sender counts as not vouched for.

The rule is **off by default**. Changing it moves no notice that already arrived.

### Declined and blocked senders

The requests list does not show a blocked sender's notices, nor a declined sender's notices received up to the decision (`isListedRequest`). A declined sender's later notices show there again. A blocked sender's later notices are not stored. Declining or blocking deletes no stored copy.

## Accepting a stranger

When a sender becomes `accepted`, by `setSender` or by a [first share](#known-senders), the layer moves that sender's requests notices to the inbox and then fetches and stores the waiting copies. Before that, **nothing of a stranger's item is stored**.

An app MAY show a preview first: it calls [`layer.getSignedCopy`](signed-copies.md#get-a-signed-copy-layergetsignedcopy) on the sender's layer as the owner, with the owner's sign-in, and stores nothing.

A fetch can fail, for example because the sender removed the access. The sender stays accepted, and no copy is stored.

## Fetching and repeats

The layer fetches a copy for a notice in the inbox with the event `shared` or `updated`, and after an accept. It calls `layer.getSignedCopy` on the sender's layer with a token of the owner; the OAuth scope for this is `COPY_SCOPE`. It stores the copy only after the [bundle check](signed-copies.md#checking-a-bundle) passes (`verified` or `account-not-checked`), and only if the copy's `owner` is the sender, its `recipient` the owner and its `uri` that of the notice. The events `deleted` and `unshared` never remove a stored copy.

- A notice with the `sender` and `noticeId` of a stored `notice` is a **repeat**, however old. Nothing is stored or fetched.
- A version is named by the sender's item address and its CID. **One record for each version:** one that is already stored is not stored again.
- When the layer knows the CID before fetching, as from [`layer.listShared`](layer-methods.md#list-shared-items-layerlistshared), it does not fetch a version that has a stored copy or a deleted marker.
- A notice carries no CID. If a new notice leads to a version that is stored or marked as deleted, the fetched copy is discarded unstored.

## Deletion

`deleteReceivedCopy` removes **one stored copy** for good. **It is final: there is no trash and no undo.** The sender's original and other people's copies are not affected.

Each stored version has its own address. To delete a message with several stored versions, the app calls the method once for each. Deleting an address with no copy, also a second time, succeeds and changes nothing.

The layer MUST NOT bring the version back because of a repeated notice or a `listShared` check. It keeps a small [`deletedMarker`](#records) with the item address, the CID and the time: no subject, text or other content. A new version from the sender has another CID and may arrive as usual.

What deletion cannot do:

- An export that was saved before still holds the copy.
- Whoever read the copy, also an app, may have kept what they read.
- The notice of the item stays. It holds no content.

An app can delete a received copy but never change one.

## What a sender never learns

A sender is never told that they were declined or blocked, or that their message was deleted. Their `notify` calls are answered as anyone's.

## Test vectors

In the types package, under `vectors/inbox/`. The keys in them are public test keys: never accept them.

`cases.json` has these lists, each entry with a `name` and the `expected` result:

| List | Input |
| --- | --- |
| `permissions` | `method` and the caller's `permissions`: whether the call is allowed |
| `types` | `owner`, `now` and the caller's `grants`: the approved types |
| `placement` | `ruleOn`, `vouched` and, if any, `decision` |
| `requests` | A notice's `receivedAt` and, if any, the sender's `decision` record: whether the requests list shows it |
| `addresses` | `uri` and `owner`: whether it is a received copy of the owner |
| `notices`, `markers` | A `record`: whether `isInboxNotice` or `isDeletedMarker` accepts it |
| `decisions`, `senderRules` | A `record`: whether its schema accepts it |

`received-copy.json` is one `receivedCopy` record with a signed bundle that verifies.
