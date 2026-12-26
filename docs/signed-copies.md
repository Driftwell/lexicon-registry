# Signed copies and notices

A signed copy lets a recipient prove later what they received and from whom, even if the sender's layer is gone. This page has the exact format of a signed copy, the bundle that carries its evidence, and the two methods `layer.getSignedCopy` and `layer.notify`. Names of our types are given without the prefix of our namespace (see `namespace.json`). The background is in [the spec](spec.md#signed-copies-and-notices). These rules were chosen on 2026-12-24 and can change until the types are published to the network.

The types package has a function for each rule that code can check. None of them uses the network.

## Signed copy

The object `layer.defs#signedCopy`.

| Field | Required | Content |
| --- | --- | --- |
| `owner` | yes | DID of the owner of the item, who sends the copy |
| `recipient` | yes | DID of the one recipient |
| `uri` | yes | `entity://<DID>/<type>/<key>`, the [address of the item](entity-uri.md). Its DID MUST equal `owner` |
| `cid` | yes | [CID](#cid) of `record`, as text. It MUST match |
| `record` | yes | The version of the item, an object in its JSON form |
| `deliveredAt` | yes | When the copy was signed, as an AT Protocol datetime |
| `sig` | yes | `key`, the `did:key` that signed, and `value`, the signature in base64url without padding |

```json
{
  "owner": "did:plc:ana",
  "recipient": "did:plc:ben",
  "uri": "entity://did:plc:ana/net.sample.message/3lab7x",
  "cid": "bafyrei...",
  "record": { "$type": "net.sample.message", "to": ["did:plc:ben"], "text": "It is booked.", "createdAt": "2026-12-23T10:05:00Z" },
  "deliveredAt": "2026-12-23T10:06:00Z",
  "sig": { "key": "did:key:zDn...", "value": "base64url..." }
}
```

## Signed bytes

The signed bytes are one DAG-CBOR map: **the copy with every member except `sig`**.

1. Take the copy as an object. Remove the member `sig`, and nothing else. Every other member stays, also a [`$type`](#forms-of-the-fields) and fields that a later version added, so that nothing can be added or removed unnoticed. A member that is absent is not added.
2. Encode the object as DAG-CBOR under the [AT Protocol data model](https://atproto.com/specs/data-model). `uri`, `cid`, `owner`, `recipient` and `deliveredAt` are text strings, exactly as written: `cid` is **not** a CBOR link.
3. In every member, so also inside `record`, at any depth:
   - `{"$link": "<CID>"}` is a link: CBOR tag 42 around a byte string of one zero byte followed by the binary CID.
   - `{"$bytes": "<base64>"}` is a byte string of the decoded bytes. The base64 is the standard alphabet; padding may be left out.
   - A blob is a map with the four members `$type` (`blob`), `ref` (a link), `mimeType` and `size`.
   - Every other object is a map, also its `$type`. Arrays, strings, booleans and `null` are the same in CBOR.

DAG-CBOR has one encoding of each value: definite lengths, the shortest form of each number, and map keys ordered by the length of their UTF-8 bytes, then by those bytes. So the order of the members in the JSON does not matter. Strings are taken as they are, without Unicode normalization.

A copy whose signed members hold a value outside the data model has no bytes and is refused as `malformed`:

- A number that is not a whole number from -(2^53-1) to 2^53-1.
- Text, in a value or a key, with a lone surrogate.
- A key `__proto__`, or a key of more than 8192 bytes in UTF-8.
- An array or object of more than 131072 entries.
- More than 257 arrays and objects one inside another, the copy itself counted. A link and bytes are not counted.
- A `$type` that is not text or is empty.
- A `$link` or `$bytes` that is not the only member of its object, or is not text.
- A `$link` that is not a CIDv1 of codec DAG-CBOR (`0x71`) or raw (`0x55`) with a SHA-256 hash, as text of at most 128 characters.
- A `$bytes` that is not base64 of the standard alphabet. Padding may be left out, but if present it is complete: `AA` and `AA==` are accepted, `AA=` is not.
- An object whose members `/` and `bytes` are equal and are both text, both numbers or both booleans, whatever else it holds. AT Protocol libraries take it for a link. With `null`, arrays or objects, or with two different values, it is an ordinary map.
- A blob without exactly `$type`, `ref` (a link of codec raw), `mimeType` (text with a `/`) and `size` (a whole number, not negative).

`sig` is not signed, so members of `sig` other than `key` and `value` are ignored.

### CID

`cid` is the CID of `record` alone: encode `record` as above, hash the bytes with SHA-256, and make a CIDv1 with the codec DAG-CBOR (`0x71`), written in base32 with the prefix `b` (it starts with `bafyrei`).

## Signature

- ECDSA over the SHA-256 of the signed bytes, with the **owner's layer key**: P-256 or secp256k1.
- `sig.value` is the 64 bytes `r` and `s`, 32 bytes each ("compact", not DER), with a low `s` (at most half the order of the curve), written in base64url **without padding**. Refuse any other way of writing the same signature.
- `sig.key` is the public key as a `did:key`: `did:key:z` and the base58btc form of the bytes of the curve (`0x80 0x24` for P-256, `0xe7 0x01` for secp256k1) followed by the 33-byte compressed point.

## Checking a copy

A check needs the copy and the owner's [layer declaration](layer-records.md#layer-declaration-layerdeclaration). The checks are made in this order, and the first that fails gives the reason.

| Reason | The copy is refused when |
| --- | --- |
| `malformed` | A required field is missing or has the wrong [form](#forms-of-the-fields), or the copy holds a value outside the [data model](#signed-bytes) |
| `owner` | `uri` is not an `entity://` address in [normal form](entity-uri.md#address-of-a-private-item), or its DID is not `owner` |
| `cid` | `cid` is not the CID of `record` |
| `declaration` | The declaration does not match its schema: it needs `$type` (`<namespace>.layer.declaration`), `createdAt` and `keys`, at least one entry, and at most 1000, each with `key` (a DID) and `validFrom` (a datetime) and, once ended, `validUntil` (a datetime) |
| `unknown-key` | `sig.key` is not the `key` of any entry of `keys` |
| `key-not-valid` | No entry of this key covers `deliveredAt`: from `validFrom` up to, but not including, `validUntil` |
| `signature` | `sig.value` is not a signature of the [signed bytes](#signed-bytes) by `sig.key`, in the form [above](#signature) |

Other fields of the declaration, such as `service` and `updatedAt`, are not read, so a wrong value in them changes nothing. Datetimes are compared as instants, to the millisecond: further digits are cut off. A `sig.key` that is listed but is no P-256 or secp256k1 key gives `signature`.

Apart from its form, the check uses **only `keys`** of the declaration. A declaration without `service` is as good as any: its owner has left their layer, and old copies stay provable.

The recipient SHOULD keep the copy together with the owner's declaration and its repository proof, as a [bundle](#copy-bundle), so that it can be checked if the owner's account disappears.

### Forms of the fields

| Field | Form |
| --- | --- |
| `owner`, `recipient`, `sig.key` | A DID: `^did:[a-z]+:[A-Za-z0-9._:%-]*[A-Za-z0-9._-]$`, at most 2048 characters |
| `uri` | A URI: `^[A-Za-z][A-Za-z0-9+.-]*:(?://)?[^\s/][^\s]*$` (`\s` is any white space, as in JavaScript), at most 3072 bytes in UTF-8 |
| `cid` | A CID of at most 128 characters, written in its usual way: CIDv1 in base32 with the prefix `b`, or CIDv0 (`Qm...`) |
| `record` | An object that is not a link or bytes |
| `deliveredAt` and the datetimes of the declaration | An AT Protocol datetime: `YYYY-MM-DDTHH:MM:SS`, an optional fraction, then `Z` or `+HH:MM` or `-HH:MM` (not `-00:00`), at most 64 characters. Month 01 to 12, day 01 to 31, hour 00 to 23, minute and second 00 to 59. A day that the month lacks counts into the next month, as the AT Protocol libraries read it. In UTC the year is 0000 to 9999 |
| `sig.value` | Text without a lone surrogate, of at most 1024 bytes in UTF-8 |

A `$type` is not needed in the copy, in `sig` or in an entry of `keys`. If there is one, it names the definition: `org.example.layer.defs#signedCopy`, `org.example.layer.defs#signature` or `org.example.layer.declaration#key`. Another value gives `malformed`, and in `keys` gives `declaration`.

`checkSignedCopy` makes the first three checks, `verifySignedCopy` all of them, and `signCopy` signs.

## What a verified copy proves

It proves that a key that the declaration lists for `deliveredAt` signed this content, at this address, for this recipient.

**`deliveredAt` is the signer's claim.** Nothing shows when the copy was really signed. Whoever holds an old layer key, such as a former provider, can still sign a copy with an earlier date, inside the time for which the key was valid.

The declaration itself has to come from the owner's repository: a check of a copy alone does not show that. The bundle does.

The owner MUST be told by the interface that `delivered` items are provable.

## Copy bundle

The object `layer.defs#copyBundle` holds a copy with its evidence, so that any app can check it offline.

| Field | Required | Content |
| --- | --- | --- |
| `copy` | yes | The signed copy |
| `receivedAt` | yes | When it was received |
| `declaration` | yes | `record`, the owner's declaration; `proof`, the CAR file that `com.atproto.sync.getRecord` returns for it, at most 1 MiB; `fetchedAt` |
| `identity` | no | The owner's identity data: `fetchedAt`, and `operations` or `document` |

The identity data holds the account key that signed the repository:

| DID method | Member | Content |
| --- | --- | --- |
| `did:plc` | `operations` | The full operation log, as `https://plc.directory/<DID>/log` returns it, oldest first |
| `did:web` | `document` | The DID document as seen at that time. It has no history |

It is optional, because the directory or website may be down when the copy arrives. **The layer SHOULD add it later.** Identity data of the wrong kind for the method counts as missing.

**As a file**, a bundle is one JSON file that holds this object, in the JSON form of the data model: the binary `proof` is `{"$bytes": "<base64>"}`.

## Checking a bundle

The check uses only the bundle. In this order:

1. The bundle matches its schema.
2. The copy passes [all checks](#checking-a-copy) with `declaration.record`.
3. The proof is a CAR file with one root, a commit of the repository of `copy.owner`. Every block matches its CID. The repository holds, at `<namespace>.layer.declaration/self`, exactly the CID of `declaration.record`, and that block is in the file.
4. With identity data, the account key signed that commit:
   - `did:plc`: check the whole log. The first operation hashes to the DID, each later one names the CID of the one before it, and each is signed by a rotation key of the one before. The commit may be signed by the **present** `#atproto` key of the log, or by an **earlier** one.
   - `did:web`: the `#atproto` key of the document, whose `id` is the DID.

The result has a `status`, and unless invalid, `accountKey`:

| `status` | `accountKey` | Meaning |
| --- | --- | --- |
| `verified` | `current` | `did:plc`: the key is the latest of the log |
| `verified` | `earlier` | `did:plc`: a later operation replaced the key. **Whoever holds that old key could have made this evidence** |
| `verified` | `as-seen` | `did:web`: the key is that of the document that was seen |
| `account-not-checked` | `not-checked` | No identity data. All other checks passed. The account key is neither valid nor false |
| `invalid` | | `reason`: a reason of the copy check, `proof`, `identity` (the log or document is not one of this DID) or `account-signature` |

`verifyCopyBundle` does this.

## What stays unproven

A check offline cannot show the following.

- For `did:plc`: that no newer operation existed when the log was fetched. A log that is cut off at the end still checks out, so a replaced key can then look `current`.
- For `did:web`: that the document was genuine. It only shows what the server saw.
- The fetch times, `receivedAt` and `deliveredAt` are claims of whoever wrote them.
- That the declaration is still the present one. It may have changed since.

## Get a signed copy: `layer.getSignedCopy`

A query with `owner` and `uri`, an `entity://` address. It returns a [signed copy](#signed-copy) of the **current version**, with the caller as `recipient` and nobody else named. `deliveredAt` is the time of signing, so two calls may give two different copies.

It needs AT Protocol **service authentication**, like the [other layer methods](layer-methods.md#calls-and-authentication), and a grant of the caller with the copy mode `delivered` that covers the item. The layer checks in this order and answers with the first that fails.

| Step | Error |
| --- | --- |
| The form of the call, including a `uri` that is not an `entity://` address | `InvalidRequest` |
| Authentication | The XRPC authentication error |
| The owner's account is on this server, and the caller's access does not wait for the owner's confirmation | `AccountUnavailable` |
| The item exists and a grant lets the caller read it | `ItemNotFound` |
| One of those grants is `delivered` | `CopyNotAllowed` |

A missing item and one without a grant give the same `ItemNotFound`, so that existence is not revealed.

## Notices: `layer.notify`

A notice tells a recipient's layer that an item was shared, updated, deleted or no longer shared. It is a procedure. `owner`, in the query, is the **recipient**. The sender is the authenticated caller.

| Input | Content |
| --- | --- |
| `event` | `shared`, `updated`, `deleted` or `unshared`. A receiver accepts another value and may ignore the notice |
| `uri` | `entity://` address of the item |
| `collection` | Type of the item, the same as in `uri` |
| `noticeId` | 1 to 128 characters from `A-Z a-z 0-9 . _ ~ : -`, as a `requestId`. New for each notice, the same in every retry |

There is no output. **A notice MUST NOT carry content.** Any other field, or a missing one, is refused with `InvalidRequest` (`checkNoticeRequest`).

### Who signs the call

The sender's layer server calls with a service token **issued by the sender's account**: it asks the sender's PDS for one, using the sender's sign-in. The OAuth scope for this is `NOTICE_SCOPE`.

| Claim | Value |
| --- | --- |
| `iss` | The owner in `uri`. A token of anyone else, such as the sender's layer server, is refused |
| `aud` | The recipient's layer service: its DID, `#` and service ID |
| `lxm` | `<namespace>.layer.notify` |
| `exp`, `jti` | Required. Expired and reused tokens are refused |

The token is signed by the `#atproto` key in the sender's DID document, with `ES256K` or `ES256` (`checkNoticeToken`).

### The receiver

In this order:

| Step | Answer when it fails |
| --- | --- |
| The form of the call | `InvalidRequest` |
| The token | The XRPC authentication error |
| The recipient's account is on this server | `AccountUnavailable` |

A repeat of a `noticeId` **from the same sender to the same owner** is answered with success and does nothing more. The receiver remembers the IDs for longer than the 3 days of retries; 7 days are recommended. Which notices go to the requests list is part of the inbox, not of this method.

### The sender

- **Before every try**, read the recipient's declaration again (`findNoticeTarget`).
- No declaration, or one without `service`: the recipient has no layer. Send no notice, stop retrying, and let the owner send a link instead.
- An invalid declaration: contact no server, also not one that you remember.
- A failed fetch of the declaration says nothing: try again later.
- Other failures MAY be retried for up to 3 days, with the same `noticeId` and a new token. A recipient can also call `layer.listShared` to catch anything missed.

## Test vectors

In the types package, under `vectors/signed-copy/` and `vectors/notify/`. The keys in them are **public test keys**: never accept them.

`signed-copy/cases.json` has `keys`, each with `did` and `privateKey` in hex, and `cases`. Each case has a `name`, a `copy`, the `declaration` record to check it with, `expected` (`{"valid": true}` or `{"valid": false, "reason": ...}`) and, unless the copy is `malformed`, its [signed bytes](#signed-bytes) in `bytes` as base64url.

`signed-copy/bundles.json` has `cases`, each with a `name`, a `bundle` in its file form, and `expected`: the result of the [bundle check](#checking-a-bundle).

`notify/cases.json` has `requests`, each with an `input` and the `check` result of its form, and `tokens`, each with a `token`, the sender's `didDocument`, the receiver's `audience`, the `sender` (owner in the URI), `now`, the `usedIds` that the receiver remembers and `expected`.
