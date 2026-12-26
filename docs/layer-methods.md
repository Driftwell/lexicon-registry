# Layer methods

The methods by which others read an owner's shared items and ask for changes to them: `layer.getItem`, `layer.listShared`, `layer.requestChange`, `layer.getRequest` and `layer.listGrants`. Names are given without the prefix of our namespace (see `namespace.json`). The background is in [the spec](spec.md#api), and the records that these methods work with are in [layer records](layer-records.md). These rules were chosen on 2026-12-24 and can change until the types are published to the network.

The spec has ten public methods. The other five are defined separately: `getSignedCopy` and `notify` are in [signed copies and notices](signed-copies.md), and `confirmMove` is in [planned moves](move.md). The methods for the files of items, `getFile` and `uploadFile`, are in [files of private items](files.md). The owner-only methods, which the spec does not count among the ten, are in [the inbox](inbox.md).

The types package has a function for each rule that code can check. None of them uses the network.

## Calls and authentication

All five methods need AT Protocol **service authentication**: a token whose issuer is the caller and whose audience is the layer server. There are no anonymous calls, also not for a public record.

Every call names the owner's DID in the `owner` query parameter, also the procedure `requestChange`, because one server can hold many accounts. Item addresses are `entity://` addresses of private items or `at://` addresses of public records, as in [item addresses](entity-uri.md).

Errors have HTTP status 400, with `error` and `message`. A request that does not have the right form gets the standard XRPC error `InvalidRequest`, which no method declares.

| Error | `getItem` | `listShared` | `requestChange` | `getRequest` | `listGrants` |
| --- | --- | --- | --- | --- | --- |
| `ItemNotFound` | yes | | yes | yes | |
| `ChangeNotAllowed` | | | yes | | |
| `StaleBase` | | | yes | | |
| `InvalidRecord` | | | yes | | |
| `FileNotFound` | | | yes | | |
| `AccountUnavailable` | yes | yes | yes | yes | yes |
| `RequestIdReused` | | | yes | | |

`AccountUnavailable`: the owner's account is not on this server, its PDS cannot be reached for a public record, or the caller's imported access still waits for the owner's confirmation. `requestChange` also answers it while a [confirmed move](move.md#no-changes-after-confirming) stops changes.

`limit` is 1 to 100, and 50 when missing. A `cursor` is opaque.

## Get an item: `layer.getItem`

Takes `owner` and `uri`. Returns `uri`, `cid`, `record` and `copy`.

It returns **only the current version**. Old versions are not kept, so there is no way to ask for one.

`copy` is what the reader MUST respect: `live`, `cached` or `delivered` ([spec](spec.md#grants)). If several grants cover the item, it is the one that lets the reader keep the most: `delivered`, then `cached`, then `live`. An unknown value counts as `live`.

`ItemNotFound` is the answer when the item does not exist, belongs to another owner than `owner`, or no grant lets the caller read it. The three are not told apart, so that existence is not revealed.

## List shared items: `layer.listShared`

Takes `owner`, `cursor` and `limit`. Returns `items`, a new `cursor`, `more` and sometimes `reset`.

Without a cursor, it lists every item that the caller can read now. With the cursor of an earlier answer, it lists only what changed since: items added, changed, deleted or no longer shared, each once with its latest state. Keep the cursor, which is always returned. While `more` is true, call again with it.

| Entry | Meaning | Fields |
| --- | --- | --- |
| `#sharedItem` | The caller can read this version | `uri`, `collection` (the type of the item), `cid` |
| `#deletedItem` | Deleted while the caller could read it | `uri` |
| `#unsharedItem` | No longer shared: the grant was removed or has expired | `uri` |

A removal carries the address only. An item is reported only to a caller that could read it, and nothing that happens to it after the access ended is reported: an item that is deleted after a grant was removed stays "no longer shared".

`reset: true` says that the server could not use the cursor, for example after the account moved. The answer is as without a cursor. When all its pages are read, the caller drops every item that was not listed.

## Ask for a change: `layer.requestChange`

A procedure. Every request has `requestId` and `operation`, and may have `message` (free text for the owner) and `sig` (see [signed summary](#signed-summary)).

| `operation` | Needs | May have | Asks to |
| --- | --- | --- | --- |
| `create` | `collection`, `record` | `resultCid` | Make a new item of the type |
| `update` | `item`, `baseCid`, `patch` | `resultCid` | Change the item |
| `delete` | `item`, `baseCid` | | Delete the item. **A delete is final: there is no trash and no undo** |
| `share` | `item`, `grant` | | Give one more person or service read access to the item |

Any other field, or a missing one, is refused with `InvalidRequest`, also inside `grant` and `sig`. The schema cannot say this, so a layer MUST check each request with `checkChangeRequest`. It answers `valid`, `malformed`, `layer-type` or `never-shared`: a request that names a [protected type](layer-records.md#protected-types), or a `share` of an item of a type that is [never shared](mail-records.md#never-shared) (`mail.sent`, `mail.state`), is refused with `ItemNotFound` or `ChangeNotAllowed`, and nothing is saved.

The answer has `status`, `accepted` or `pending`, and where they apply `uri` and `cid`:

| Case | `uri` | `cid` |
| --- | --- | --- |
| `create` accepted | the new address, always | the new version |
| `create` pending | none yet | none |
| `update` accepted | the item | the new version |
| `delete` accepted | the item | none |
| `share` accepted | the item | the current version of the item; a [repeat](#request-ids-and-repeats) may leave it out |
| `update`, `delete`, `share` pending | the item | none |

A `create` whose record has another `$type` than `collection` gives `InvalidRecord`.

### Share

The proposed `grant` has one `audience`, `access`, which can only be `read`, and optionally `copy` and `expiresAt`. It has no `items`, `operations` or `fields`: the item is the one in `item`, and the request cannot ask for more.

A `share` is allowed only on an item covered by a `write` grant that the caller holds, **whatever operations that grant lists**. It waits for the owner, unless such a grant lists `share`.

### Order of checks

The layer checks in this order and answers with the first that fails.

1. The form of the request: `InvalidRequest`, or for `layer-type` and `never-shared` the refusal of step 5: `ChangeNotAllowed`, or `ItemNotFound` if the caller cannot read the item.
2. Authentication.
3. The account: `AccountUnavailable`.
4. A [repeat](#request-ids-and-repeats) of the `requestId`: the first answer, or `RequestIdReused`.
5. A grant: `ItemNotFound` if no grant lets the caller read the item, `ChangeNotAllowed` if no single grant allows the operation and every changed field. Permissions of different grants are never combined.
6. `baseCid` against the current record: `StaleBase`.
7. The patch is applied and `resultCid`, if present, is compared: `InvalidRequest`.
8. The result against its Lexicon, also a changed `$type`: `InvalidRecord`.
9. Files that the result adds, as in [files of private items](files.md#files-in-change-requests): `ChangeNotAllowed` for a public record, then `FileNotFound`, then `InvalidRecord` for a wrong type or size.
10. The signature: `InvalidRequest`.

With `write` access the change is saved. With `suggest` it waits for the owner as a [suggestion](layer-records.md#suggestion-layersuggestion), and steps 5 to 9 are done again before it is saved. The layer handles requests for one item one at a time.

A request that changes only some fields is checked with `patchAllowedByFields`, against the current record.

## The patch

`patch` is a **string that holds the JSON text** of an [RFC 6902](https://www.rfc-editor.org/rfc/rfc6902) JSON Patch.

This differs from the example in the spec, which shows `patch` as a JSON array. A patch holds any JSON value in `value`, such as the string `"done"`, and a Lexicon cannot declare that: its `unknown` must be an object. So the request of the spec is sent as:

```json
{
  "requestId": "01JFTB3K5D",
  "operation": "update",
  "item": "entity://did:plc:ana/org.example.task/3lab2c",
  "baseCid": "bafyrei...",
  "patch": "[{\"op\":\"replace\",\"path\":\"/status\",\"value\":\"done\"}]",
  "message": "Venue confirmed"
}
```

The patch applies to the record in its JSON form, with `$link` and `$bytes`. Use `writePatch`, `readPatch` and `applyPatch`. A patch that cannot be read or applied is refused with `InvalidRequest`. Either every operation applies or none does.

| Limit | Value |
| --- | --- |
| Patch text | 1 MiB in UTF-8 |
| Operations | 10,000 |
| Document, at any step | 8 MiB as JSON text |
| Values copied by all `copy` operations together | 8 MiB as JSON text |
| Nesting of arrays and objects | 257 levels |

A patch is also refused if an object in its text has a key twice, or if it has a `__proto__` key or path segment. Members that an operation does not use are ignored.

### Field limits

A grant with `fields` limits what a patch can change ([field limits](layer-records.md#field-limits)). `patchAllowedByFields` tells whether a patch of a record stays inside:

- A pointer covers its field and everything below it, by whole segments.
- Both paths of `move` and `copy` count. `test` changes nothing and does not count.
- **Adding or removing an array entry needs the whole array covered**, also by `move` or `copy`, because other entries change position. Replacing an entry needs only that entry.

## StaleBase

`baseCid` is not the CID of the current version. The error carries the current CID beside the usual fields:

```json
{ "error": "StaleBase", "message": "The item changed", "currentCid": "bafyrei..." }
```

A Lexicon cannot declare the extra field. With `@atproto/lex` it is in the `body` of the error, and `readCurrentCid` reads it. A proxy may drop it. **A caller that gets no `currentCid` reads the item with `getItem`.** Then it makes its change again on the current version.

## Request IDs and repeats

`requestId` is 1 to 128 characters from `A-Z a-z 0-9 . _ ~ : -` (`isRequestId`), unique per caller and owner account.

A caller may send a request again, for example after a lost answer. The same `requestId` with the same content gets the first answer, and with other content `RequestIdReused`. **A request that was refused at once does not use up its ID**: send it again, corrected, with the same ID.

The content of a request is compared after the patch and record are gone, so it is:

| `operation` | Compared |
| --- | --- |
| `create` | type and `resultCid`, which the layer computes from `record` |
| `update` | `item`, `baseCid` and `resultCid` |
| `delete` | `item` and `baseCid` |
| `share` | `item`, and of the grant the audience, copy mode (missing means `cached`) and `expiresAt` as text |

`message` and `sig` do not count. `compareRequests` does this with a history record or a suggestion.

**A layer MUST keep the `resultCid` that it computes in the suggestion of a held `create` or `update`**, also when the request had none, and keep it there after the outcome. The record and the patch are removed then, and the CID is what remains to compare with.

The first answer is given from what is kept, also after a move. A request that was held has a suggestion, so its answer is `pending` even after the owner decided: `getRequest` gives the current state. Every other one was `accepted`.

A repeat of an accepted `share` answers `accepted` with the item address and **may leave out `cid`**: history keeps no CID for a `share`, and the item may have changed since.

For an `update`, the repeat needs a `resultCid` to compare. It is the one it carries, or else the layer computes it from its patch while `baseCid` is still current.

**The limit of this:** when the version of `baseCid` is gone, because the `update` was saved or the item changed or was deleted for another reason, a *different* patch with the same `requestId`, `item` and `baseCid`, without `resultCid`, cannot be told from a repeat: it gets the first answer and **is not applied**. So callers SHOULD send `resultCid` with every `update`, and SHOULD never use a `requestId` for a second change.

## Check a request: `layer.getRequest`

Takes `owner` and `requestId`. Returns `status`, and where known `uri`, `cid` and `reason`. It **never returns the content** of the request.

| `status` | Meaning |
| --- | --- |
| `accepted` | Saved |
| `pending` | Waits for the owner |
| `rejected` | The owner refused it, or it could no longer be saved |
| `stale` | The item changed or was deleted before the owner decided |

`uri` and `cid` of an accepted `create` are the new address and version. A `share` has no `cid` here.

`reason` is a fixed code, never free text: `ownerRejected`, `itemChanged`, `itemDeleted`, `notAllowed` or `invalid`. It may be missing, for example after a move, because a stored outcome has no reason.

`ItemNotFound`: this caller sent no request with this ID to this owner. The requests of other callers are not revealed.

## List own grants: `layer.listGrants`

Takes `owner`, `cursor` and `limit`. Returns `grants`, `permissions` and, while there are more grants, `cursor`.

It lists **only the caller's own active access**. Each grant has `uri`, `access`, `operations`, `copy`, `items` or `collections`, and `fields` and `expiresAt` when set. The values are what the grant really allows (`grantTerms`): a write grant without `operations` and `copy` is listed with `update` and `cached`.

`permissions` holds the names of the owner-only permissions that the caller has: `inboxRead`, `inboxManage`, `inboxDelete` ([connect requests](connect.md)). Every page has them all.

Expired grants, grants and permissions that were removed by disconnecting, and imported ones that wait for the owner's confirmation do not appear. After disconnecting, both lists are empty, without an error.

## What is not revealed

- Without a grant, a missing item and an existing one give the same `ItemNotFound`.
- A removal in `listShared` carries an address only, and nothing that happens after access ended is reported.
- `listGrants` never shows another audience's grant, so a recipient who was shared with in secret stays hidden.
- `getRequest` gives no content, and no other caller's requests.

## Signed summary

An author with a layer key SHOULD sign each request. The signature does not cover the patch or the record. It covers a short summary that names the versions before and after, so that history can keep it without keeping content.

The summary is this object:

| Field | `create` | `update` | `delete` | `share` |
| --- | --- | --- | --- | --- |
| `$type`: `<namespace>.layer.defs#changeSummary` | yes | yes | yes | yes |
| `owner`: DID of the owner | yes | yes | yes | yes |
| `requestId` | yes | yes | yes | yes |
| `operation` | yes | yes | yes | yes |
| `item` | | yes | yes | yes |
| `collection` | yes | | | |
| `baseCid` | | yes | yes | |
| `resultCid`: CID of the record after the change | yes | yes | | |
| `grant`: the proposed grant, exactly as sent | | | | yes |

- The bytes are the summary as **DAG-CBOR**. CIDs are strings, not CBOR links.
- The signature is ECDSA with SHA-256, compact, with a low S, by the author's layer key, P-256 or K-256.
- The request carries `sig` with `key`, the `did:key`, and `value`, the signature in base64url without padding. A signed `create` or `update` MUST carry `resultCid`.

`$type` is a fixed name. It is no Lexicon definition, because a summary is never sent.

The layer computes the CID of the changed record itself and refuses the request if `resultCid` differs. It also refuses a signature that does not verify with a key that the author's [declaration](layer-records.md#layer-declaration-layerdeclaration) lists as valid now (`findDeclaredKey`).

A signed `update` says: this author asked to turn exactly version A of this item into version B. `owner` stops a replay to another account. A signed `create` names no address, which does not exist yet: it covers the owner, the type and the content.

### From history

Every signed value is in the [history record](layer-records.md#history-layerchange) or in its item address: `owner` is the DID of the address, and the `collection` of a `create` is its type. `changeSummaryFromHistory` rebuilds the summary, and `verifyChange` checks the signature. It does not say that the key was the author's: check that too.

### What it costs

- A client that signs must apply the patch and compute the CID itself, exactly as the layer does. `applyPatch` and `recordCid` do this.
- The signature does not cover `message`.
- Later, nobody can see the values from the history alone. Someone who kept a copy of a version can check that it is the one that was signed.

```js
const after = applyPatch(record, readPatch(patch));
const request = { requestId, operation: 'update', item, baseCid, patch };
const resultCid = await recordCid(after);
const sig = await signChange(changeSummary(owner, { ...request, resultCid }), keypair);
// Send { ...request, resultCid, sig }.
```

## Test vectors

In the types package, under `vectors/change-requests/`. The keys in them are public test keys.

| File | Content |
| --- | --- |
| `patch.json` | `cases`, each with a record `before`, the `patch` text, the record `after`, `baseCid` and `resultCid` |
| `summaries.json` | `cases`, each with a `history` record and `valid`: whether its signature verifies from that record alone. The valid one of each operation also has the `summary` and its `bytes` in base64url. The others have another owner, a changed item or `requestId`, or a wrong CID |
| `requests.json` | `cases`, each with an `input` of `requestChange` and the `check` result of its form |
