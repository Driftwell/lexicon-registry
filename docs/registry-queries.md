# Registry queries

The public queries by which apps find editors in a registry: `registry.searchEditors`, `registry.getEditors` and `registry.listEditorVersions`, and the result shapes of all registry queries. The queries for whole services are in [Service listing](service-listing.md). Names are given without the prefix of our namespace (see `namespace.json`). The record that a registry indexes is `layer.editor`, described in [Public records](public-records.md#editor-listing-layereditor). [The spec](spec.md) says that anyone can build a registry of these records but defines no queries, so they are an addition. They can change until the types are published to the network.

All three editor queries are public XRPC queries: they only read, and need no authentication.

## Editor result: `registry.defs`

`searchEditors` and `getEditors` answer with editor results (`registry.defs#editorResult`).

| Field | Required | Content |
| --- | --- | --- |
| `uri` | yes | Address (`at://`) of the editor record |
| `status` | yes | See below |
| `active` | only when `active` | The content of the editor (`#activeEditor`) |
| `reason` | no | A public reason, never for an `active` result |

| Status | Meaning |
| --- | --- |
| `active` | Valid and not hidden |
| `invalid` | The record is not a valid editor record |
| `unavailable` | The account is not active |
| `deleted` | The record was deleted |
| `hidden` | The registry hides it. `reason` may be `malware-or-phishing`, `impersonation`, `spam`, `illegal-content` or `code-mismatch` |
| `not-found` | The registry does not know the address |

Treat an unknown status as not active.

A result has the `active` part if and only if its status is `active`, and a result with another status must not carry any field of that part, so that no text of a hidden or deleted record is passed on. The schema cannot say this, because Lexicon objects allow unknown fields. Check each result with `isEditorResultConsistent` of the types package.

The `active` part has:

| Field | Required | Content |
| --- | --- | --- |
| `cid` | yes | CID of the record |
| `publisher` | yes | DID of the account that holds the record |
| `handle` | no | Its handle, only when the registry has verified it |
| `name`, `version`, `collections` | yes | From the record |
| `bodyFormats`, `description`, `homepage` | no | From the record. Link to `homepage` only if it is `https:` |
| `bundle` | yes | `cid`, `mimeType` and `size` in bytes |
| `bundleCheck` | yes | The registry's own check of the bundle: `pending`, `ok`, `mismatch` or `missing` |
| `firstSeenAt`, `updatedAt` | yes | When this registry first saw the editor, and last saw it change |

## Service result: `registry.defs`

`registry.searchServices` and `registry.getServices` ([Service listing](service-listing.md)) answer with service results (`registry.defs#serviceResult`).

| Field | Required | Content |
| --- | --- | --- |
| `uri` | yes | Address (`at://`) of the service record |
| `status` | yes | As for editors, see below |
| `active` | only when `active` | The content of the listing (`#activeService`) |
| `reason` | no | A public reason with the values of editor results, never for an `active` result |

| Status | Meaning |
| --- | --- |
| `active` | Valid, proven and not hidden |
| `invalid` | The record is not a valid service record, it has no passed proof, or it has no valid app record |
| `unavailable` | The account is not active |
| `deleted` | The record was deleted |
| `hidden` | The registry hides it |
| `not-found` | The registry does not know the address |

Treat an unknown status as not active. `active` does **not** mean reviewed, and apps SHOULD say so.

The `active` part has:

| Field | Required | Content |
| --- | --- | --- |
| `cid`, `record` | yes | CID and content of the service record |
| `appCid`, `app` | yes | CID and content of the app record that the service record names |
| `host` | yes | The host of `url`, which the proof is about |
| `proof` | yes | The proof that passed: `handle` or `file` |
| `checkedAt` | yes | When it was checked |

`app` is passed on without `accountIndicators`. It then no longer matches `appCid`, so a caller that wants to verify it reads the record from the PDS. A result has no ratings, user counts or lists of accounts that use a service.

The schema cannot say all of this, and it does not look inside `record` and `app`. Check each result with `isServiceResultConsistent` of the types package: only an `active` result has the `active` part, no other result has a field of it, and in an active one the record passes `checkServiceRecord` for the account in `uri`, `app` is a valid record of the type that the record names, and `host` is that of `url`.

## Search editors: `registry.searchEditors`

| Parameter | Content |
| --- | --- |
| `collection` | Only editors that create or change this record type |
| `bodyFormat` | Only editors that support this body format |
| `q` | Text, at most 256 bytes. How it matches names and descriptions is the registry's choice |
| `limit` | 1 to 100, default 25 |
| `cursor` | From the previous page |

The output is `editors` and, when there are more, `cursor`. Every result has the status `active`. The editors that the registry saw first most recently come first, with or without filters, so a request with no filter lists the newest.

## Get editors: `registry.getEditors`

`uris` takes 1 to 50 addresses of editor records. The output `editors` has one result for each, in the same order, including those that the registry has not found.

## List editor versions: `registry.listEditorVersions`

| Parameter | Content |
| --- | --- |
| `uri` | Address of the editor record |
| `limit` | 1 to 100, default 25 |
| `cursor` | From the previous page |

The output is `uri`, `versions` (newest first) and, when there are more, `cursor`. The history starts when this registry first saw the editor, so earlier versions are missing.

| Field of a version | Content |
| --- | --- |
| `cid` | CID of the record |
| `version` | Version text |
| `bundleCid`, `bundleSize` | The bundle, size in bytes |
| `collections` | |
| `seenAt` | When the registry saw this version |
| `bundleChangedWithoutVersion` | The bundle CID changed but the version text did not |
| `collectionsChanged` | The collections changed |

The two marks compare a version with the one seen before it. Both are false for the first one seen.

Only an `active` editor has a history here. For any other status, and for an unknown address, the answer is the error `EditorNotAvailable`; `getEditors` gives the status.

## Rules for callers

- `active` means valid and not hidden. It does **not** mean reviewed, and apps SHOULD say so.
- The caller MUST check the hash of the bundle itself. `bundleCheck` is what the registry found, and does not replace this.
- The caller SHOULD read the record from the publisher's PDS before the first use.
- An editor has one record, and a new version replaces it at the same address. The PDS may then delete the old bundle, so an app keeps its own copy of the bundle that the owner approved.
- To notice an update, compare bundle CIDs, not version texts: the bundle can change while the version text stays.

How an app runs an editor safely is in [the spec](spec.md#editors).
