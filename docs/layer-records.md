# Layer records

The records of a layer server: the declaration that names it, grants, history, waiting suggestions, draft links, and the task type of the first shared-task checks. Names are given without the prefix of our namespace (see `namespace.json`). The background is in [the spec](spec.md#layer-server). These rules were chosen on 2026-12-24 and can change until the types are published to the network.

The declaration is public. Every other record here is a private item with a `tid` key, kept in the layer's private storage under an [`entity://` address](entity-uri.md) and included in every export. A version of a record is named by its [CID](entity-uri.md#cid-of-a-record). A private item MUST NOT be written to a public repository.

The types package has a function for each rule that code can check. None of them uses the network.

## Layer declaration: `layer.declaration`

A public record with the key `self`. The owner's repository signature proves which layer server and keys belong to the account.

| Field | Required | Content |
| --- | --- | --- |
| `keys` | yes | The layer keys, at least one, old ones included. Each has `key` (a `did:key`), `validFrom` and, once it has ended, `validUntil` |
| `createdAt` | yes | When the declaration was made |
| `service` | no | The DID of the layer server, `#` and a service ID, such as `did:web:layer.example#entity_layer` |
| `updatedAt` | no | When it was last written |

The spec shows `service` in every declaration. It is optional here, so that an account can show that it has no layer now and still keep its keys. `service` is a plain string, because the `did` format refuses the `#` part.

### Reading a declaration

`readDeclaration` gives one of three results.

| What is read | Result |
| --- | --- |
| A valid declaration with a valid `service` | A layer at this service |
| No declaration | No layer |
| A declaration without `service` | No layer |
| A `service` that is present but not valid, or a record that does not match its schema | Invalid |

A valid `service` is a `did:plc` or `did:web` DID in [normal form](entity-uri.md#address-of-a-private-item), one `#`, and a service ID of the letters `A-Z` and `a-z`, digits and `. _ -`.

Pass `undefined` to the function only when the PDS answered that there is no record. A request that failed says nothing about the account.

For **no layer** and for **invalid**, a caller contacts no server: it sends no calls and no notices, and MUST NOT fall back to a server that it remembers. An invalid declaration is an error, not "no layer". In both cases the keys can still be used to check old signed copies, if they can be read.

### Old keys

Old keys stay listed. A key is valid from `validFrom` up to, but not including, `validUntil`. `findDeclaredKey` finds a key that was valid at a time, whether or not the declaration has a `service`. Validate the declaration first.

### Leaving a server

When an owner deletes their data and leaves a server, the server removes `service`, sets `validUntil` on the current key and keeps all keys. It does this only if `service` still names this server, and writes with `swapRecord`, so it never undoes a move to another server. During an open move the owner MUST [cancel the move](move.md#cancelling) first. After a finished move the old server deletes the data without changing the declaration.

A server that changes the declaration for another reason, such as cancelling a move, writes a new `updatedAt`. The record then has another CID, so a late write by the other server with `swapRecord` fails ([planned moves](move.md#cancelling)).

## Grant: `layer.grant`

A grant gives one person or service access to items. Sharing with a team makes one grant per member.

| Field | Required | Content |
| --- | --- | --- |
| `audience` | yes | DID of the one who gets the access |
| `access` | yes | `read`, `suggest` or `write`. Each level includes the ones before it |
| `createdAt` | yes | When the grant was made |
| `items` | one of the two | `entity://` addresses, or `at://` addresses for proposals on public records |
| `collections` | one of the two | Types of which every current and future private item is covered |
| `operations` | no | `create`, `update`, `delete`, `share` |
| `fields` | no | JSON Pointers (RFC 6901) of the fields that can change |
| `copy` | no | `live`, `cached` or `delivered`: what the reader may keep |
| `expiresAt` | no | From this time on the grant gives no access |

### Check of a grant

`checkGrant` takes the grant and the DID of the owner who holds it. It gives `valid`, or the first of these reasons.

| Result | The grant |
| --- | --- |
| `malformed` | Does not match its schema, or an item is not an [allowed address](entity-uri.md#reference-to-a-version) |
| `target` | Has both `items` and `collections`, or neither |
| `create-without-collections` | Has the operation `create` without `collections` |
| `layer-type` | Names a [protected type](#protected-types) in `collections`, or an item of one |
| `other-owner` | Lists an item of another owner |

### What a grant allows

`grantTerms` gives the access, the operations, the copy mode and the fields. Use it, not the fields of the record. An unknown or missing value never widens access.

| Case | Result |
| --- | --- |
| Refused by `checkGrant`, expired, or unknown `access` | No access at all |
| No `operations` | `update` only, for `suggest` as for `write` |
| Unknown operations | Ignored. A list of only unknown ones allows none, not even `update` |
| `access` is `read` | No operation |
| No `copy` | `cached` |
| Unknown `copy` | `live` |
| No `fields` | All fields |
| `fields` present | Only its entries. An empty list allows none |

`operations` narrows `suggest` in the same way as `write` (the spec names only `write`). The operation `share` lets a service propose read access without the owner confirming each proposal.

### Field limits

`fields` limits what can change, not what can be read. A reader of an item sees all of it.

- A pointer covers its field and everything below it: `/a` covers `/a` and `/a/b`, but not `/ab`.
- A `move` or `copy` in a JSON Patch counts for both of its paths, `from` and `path`, so both MUST be covered.

`patchAllowedByFields` applies these rules to a patch: see [field limits of a patch](layer-methods.md#field-limits).

### Waiting for confirmation

Grants from an imported export stay off until the owner confirms them, except in a [planned move](move.md) that the old server confirmed. A grant has **no field** for this state: a server that did not know an optional field would ignore it and treat the grant as active. The layer keeps the state beside the record, and the export manifest MUST carry it.

## History: `layer.change`

One record for each accepted change request.

| Field | Required | Content |
| --- | --- | --- |
| `item` | yes | Address of the item |
| `author` | yes | DID of who asked for the change |
| `operation` | yes | `create`, `update`, `delete` or `share` |
| `requestId` | yes | The caller's ID of the request |
| `createdAt` | yes | When the change was saved |
| `baseCid` | by operation | CID before: for `update` and `delete` |
| `resultCid` | by operation | CID after: for `create` and `update` |
| `changedFields` | no | Names of the top-level fields that changed. Not for `share` |
| `grantUri` | `share` | Address of the grant that was made |
| `grant` | `share` | The proposed grant: `audience`, `access`, `copy`, `expiresAt`, exactly as it was sent |
| `sig` | no | The author's signature: `key` and `value` |

History MUST NOT keep the patch, the record, any field value or the message of the request, which may quote content.

The signature still works without them, because the author signs a short summary of the request that names the resulting CID, not the patch. The history record holds every signed value, or it can be read from the item address. The encoding of the summary is in [signed summary](layer-methods.md#signed-summary). Without a signature, the history is only the owner's word about who made the change.

What history can and cannot do:

- It shows who changed which fields and when, but not the values.
- It cannot rebuild an old version. Deletes and replaced versions are final.
- For a very small item, someone who reads the history could confirm a guess of its content from the CID.

Check a record with `isHistoryRecord`.

## Suggestion: `layer.suggestion`

A request that waits for the owner: a change with `suggest` access, or a `share` that needs confirmation. It is a record, so it survives a move to another server.

| Field | Required | Content |
| --- | --- | --- |
| `requester` | yes | DID of who sent the request |
| `requestId` | yes | The caller's ID of the request |
| `operation` | yes | `create`, `update`, `delete` or `share` |
| `createdAt` | yes | When the request arrived |
| `status` | yes | `#pending` or `#outcome` |
| `item` | not for a new `create` | Address of the item |
| `collection` | `create` | Type of the new item |
| `baseCid` | `update`, `delete` | CID that the request is based on |
| `resultCid` | no | CID of the version that the request gave or would give. Not for `delete` or `share`. A layer MUST set it for a `create` and an `update` |

While **pending**, `status` holds the full request, because the owner must see it: `patch` (the JSON Patch as text, `update`), `record` (`create`), the proposed `grant` (`share`), and `message` and `sig` if the request has them.

When the request is accepted, rejected or out of date, or its item is deleted, `status` is **replaced** by the outcome, and the patch, record and message are gone for good:

| Field | Required | Content |
| --- | --- | --- |
| `state` | yes | `accepted`, `rejected` or `stale`. A deleted item gives `stale` |
| `decidedAt` | yes | When it was decided |
| `grant` | `share` | The proposed grant, also after a refusal, so that a reused `requestId` can be detected |

The other fields stay, so a repeated request gets its original result, also after a move. For this, a layer MUST keep the `resultCid` that it computes in the suggestion of a held `create` or `update`, also when the request had none, and after the outcome ([repeats](layer-methods.md#request-ids-and-repeats)). An accepted `create` has `item` and `resultCid`, and an accepted `update` has `resultCid`. The outcome has no free-text reason, which could quote content. An outcome with a patch, record or message is invalid, and so is a form of `status` that is not one of these two.

A pending suggestion keeps the [files](files.md#files-in-change-requests) that its change adds until it is decided, also after their hold would have ended.

Check a record with `isSuggestion`.

## Draft link: `layer.publication`

The link from a private draft to the public record that was published from it, which the layer SHOULD keep.

| Field | Required | Content |
| --- | --- | --- |
| `draft` | yes | `entity://` address of the draft |
| `record` | yes | `uri` (`at://`) and `cid` of the published record (`com.atproto.repo.strongRef`) |
| `createdAt` | yes | When it was published |

It holds nothing of the content of either. Check it with `isPublication`.

## Task: `task`

A small private item of our own, for sharing and changing.

| Field | Required | Content |
| --- | --- | --- |
| `title` | yes | At most 300 graphemes |
| `createdAt` | yes | When it was made |
| `status` | no | `open` or `done`; other values may be added. Missing means `open` |
| `description` | no | At most 3000 graphemes |
| `file` | no | One file (`blob`) |

## Records that hold no content

The generated validators, like other Lexicon validators, **accept unknown fields**. A schema alone therefore cannot refuse an outcome, a history record or a draft link that carries content. Whoever writes or imports one MUST check it with `isSuggestion`, `isHistoryRecord` or `isPublication`.

Each check holds a **closed list of field names** at every level: the fields in the tables above, plus `$type` with the name of the object's own type. Any other field refuses the record, whatever it is called. It also checks the fields that the operation requires and forbids, and refuses an unknown operation. A later version that adds an optional field to one of these types has to add it to the list too, and until then the field is refused. This is accepted, to keep content out.

The check cannot tell what a permitted string holds, so a server MUST NOT put content in `requestId`, `changedFields` or any other field.

## Protected types

No grant, [connect request](connect.md) or change request may name a type of the layer itself. A service that could write grants could give itself access to everything. The package exports the list as `PROTECTED_TYPES`, and `isProtectedType` answers for one type, in any case of its letters. It holds every record type under `layer`:

- `layer.change`
- `layer.declaration`
- `layer.deletedMarker`
- `layer.editor`
- `layer.grant`
- `layer.notice`
- `layer.publication`
- `layer.receivedCopy`
- `layer.senderDecision`
- `layer.senderRule`
- `layer.suggestion`

The records of the [inbox](inbox.md) are among them. A new layer record type MUST be added to it; a test fails otherwise. `task` and `vouch.ignore` are not protected.

## Test vectors

In the types package, under `vectors/layer-records/`. The signatures in them show the shape only and verify nothing.

| File | Content |
| --- | --- |
| `declaration.json` | `cases`, each with a `name`, a `record` (left out when there is none) and the `reading` expected. `keys`, each with a `record`, a `key`, a time `at` and `found` |
| `grant.json` | `cases`, each with `name`, `owner`, `now`, `grant`, the `check` result and the `terms` |
| `records.json` | `cases`, each with `kind` (`history`, `suggestion` or `publication`), `name`, `record` and `valid`. Pending suggestions also have their `cid` |
