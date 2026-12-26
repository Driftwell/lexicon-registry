# Files of private items

A private item can use files, such as the attachment of a task. They are stored by hash and follow the permissions of the items that use them. Two methods of a layer server give connected services access to them: `layer.getFile` and `layer.uploadFile`. Names are given without the prefix of our namespace (see `namespace.json`). The background is in [the spec](spec.md#api). These rules were chosen on 2026-12-24 and can change until the types are published to the network.

They cover files of **private items** only. Files of public records stay on the PDS. A file is referenced with the normal `blob` type: its CID is CIDv1 of codec raw over the SHA-256 of the bytes, beside the content type and the size.

## Calls and authentication

Both methods need AT Protocol **service authentication**, like the other [layer methods](layer-methods.md#calls-and-authentication): a token whose issuer is the caller and whose audience is the layer server. There are no anonymous calls. Both name the owner's DID in the `owner` query parameter. Errors have HTTP status 400, with `error` and `message`, and a request that does not have the right form gets `InvalidRequest`.

## Get a file: `layer.getFile`

A query with `owner`, `uri` (the `entity://` address of the item) and `cid`. It returns the raw bytes. A `uri` that is not the address of a private item is `InvalidRequest`.

**Whoever can read an item now can read every file that its current version uses.** A grant's `fields` limits only what can change, so it plays no part. The item's copy mode also covers its files.

| Header | Value |
| --- | --- |
| `Content-Type` | the stored type of the item's reference |
| `Content-Length` | the size in bytes |
| `X-Content-Type-Options` | `nosniff` |
| `Content-Disposition` | `attachment` |
| `Content-Security-Policy` | `default-src 'none'; sandbox` |
| `Cache-Control` | `no-store` |

A server MUST send all of them, so that a browser never runs a file. The caller SHOULD check that the bytes match the CID.

## Upload a file: `layer.uploadFile`

A procedure with the `owner` parameter. The body is the raw bytes, of any content type, with `Content-Type`. A missing or unusable type is `InvalidRequest`. It answers:

- `blob`: the reference to put in the record, **unchanged**;
- `expiresAt`: when the file is deleted if it is not used.

It needs an active grant of this owner with `write` or `suggest` access and `create` or `update` in its operations.

**The file is held, not saved.** It is kept for this caller and this owner only. Nobody can read it, not even the caller.

- It is deleted at `expiresAt`: 24 hours after the upload by default, and **never less than 1 hour**.
- Uploading the same bytes again extends the time. It never shortens it.
- When no grant of the caller allows uploading for the owner any more, because it was removed, has expired or the service was disconnected, the server deletes the caller's held files **at once**. Removing one of several such grants deletes nothing.
- The answer and the limits never depend on whether the owner or another caller already has the same bytes, and the full upload is always needed.

### Content type

The server stores `type/subtype` in lowercase, without parameters, at most 255 characters (`normalizeFileType`). It may correct the declared type after looking at the bytes. The type belongs to the hold or to the reference in an item, **not to the bytes**: a server may store equal bytes once, but one upload never changes the type of another. If one version refers to a file with two types, `getFile` serves the first one that `findFileRefs` lists.

### Limits

MB is 1,000,000 bytes.

| Limit | Value |
| --- | --- |
| Size of a file | every server accepts at least 10 MB; the default maximum is 50 MB |
| Held files of one caller for one owner | 100 |
| Their bytes together | 100 MB |

Empty files are refused. A server refuses a declared length over its maximum before it reads, and **stops reading** at the maximum. Send the answer before closing the connection; a client may still see only a broken connection.

The limits of held files also count the files that the caller's waiting suggestions keep, or a caller could avoid the limit with suggestions. Each distinct file counts once, so uploading a file that counts already succeeds at the limit.

## Order of checks

Each method answers with the first check that fails.

| Method | Order |
| --- | --- |
| `getFile` | form (`InvalidRequest`), authentication, account (`AccountUnavailable`), item (`ItemNotFound`), file (`FileNotFound`) |
| `uploadFile` | form, authentication, account, grant (`ChangeNotAllowed`), size (`FileTooLarge`), content (`InvalidFile`), limit (`UploadLimitReached`) |
| `requestChange` | the [order of its checks](layer-methods.md#order-of-checks); the files are step 9 |

## Errors

| Error | `getFile` | `uploadFile` | `requestChange` |
| --- | --- | --- | --- |
| `ItemNotFound` (also without a grant) | yes | | yes |
| `FileNotFound` | yes | | yes |
| `ChangeNotAllowed` (no suitable grant) | | yes | yes |
| `FileTooLarge` | | yes | |
| `UploadLimitReached` | | yes | |
| `InvalidFile` (empty, or the length does not match) | | yes | |
| `AccountUnavailable` (as for the [layer methods](layer-methods.md#calls-and-authentication)) | yes | yes | yes |

`requestChange` also answers `InvalidRecord` for a file whose type or size is wrong. `FileTooLarge`, `UploadLimitReached` and `InvalidFile` are additions to the spec.

`ItemNotFound` does not tell a missing item, one of another owner and one that the caller cannot read apart. `FileNotFound` is the same for a file that exists elsewhere and for one that exists nowhere.

## Files in change requests

`layer.requestChange` looks at the record **after** the change. A blob reference, at any depth, is **new** if the current version has no reference with the same CID, type and size (`newFileRefs`). For `create` every one is new. References that stay as they were need no check.

1. A change that adds a new reference to a **public record** is refused with `ChangeNotAllowed`, in this version.
2. Each new reference must be a file that this caller holds for this owner, or one that the caller can read now in a private item of the same owner. Otherwise `FileNotFound`, the same whether the file exists or not. Without this rule, a caller could reach another file by guessing its hash.
3. Its type and size must equal those of a hold or readable reference that allows it. Otherwise `InvalidRecord`. The record type's own `accept` and `maxSize` apply too, with the check of the record (step 8).

`checkNewFiles` does these checks in this order.

- **Saved:** the file becomes permanent in the same transaction as the change, and the caller's hold on it ends. To use it in a second item that the caller cannot read the first one for, upload it again.
- **Waiting suggestion:** it keeps its new files until it is decided, also past `expiresAt`. The caller's hold passes to it, so a second request with the same file needs a new upload or read access. At acceptance the grant and the files are checked again, and the files that the suggestion keeps count as files that the caller may use.
- **Refused, out of date or item deleted:** the files of the suggestion are removed, unless a current item, another waiting suggestion or a hold uses them.
- **Refused at once:** the hold stays as it was, so the caller can correct the request and repeat it.

## Removal

**Deleting is final:** when no current item, waiting suggestion or hold uses a file, it is removed. No old version keeps it.

An export has the files of current items and waiting suggestions, and no held uploads. After a [move](move.md), the caller uploads again.

## Mail

Mail is not affected: attachments are not part of its first version, and `message` has no file field. A [signed copy](signed-copies.md) covers the hash of a file but does not deliver the file, which must be solved before mail gets attachments.

## Functions

| Function | Rule |
| --- | --- |
| `fileCid` | the CID of the bytes |
| `normalizeFileType` | the stored content type |
| `allowsUpload` | whether a grant allows an upload |
| `checkUploadSize` | `FileTooLarge` and `InvalidFile` |
| `fitsUploadLimit` | `UploadLimitReached` |
| `holdExpiry` | `expiresAt` |
| `findFileRefs`, `newFileRefs`, `checkNewFiles` | the files of a change |
| `fileResponseHeaders` | the headers of `getFile` |

The limits are `FILE_LIMITS`, the fixed headers `FILE_RESPONSE_HEADERS`. Storing and removing files is the server's work.

## Test vectors

In the types package, under `vectors/files/`. The keys behind them are public test keys.

| File | Content |
| --- | --- |
| `cases.json` | `cases`, each with the `bytes` of a file in base64, its `cid` and the `blob` reference |
| `auth.json` | `cases` of service tokens for both methods, with the expected result of the check |
| `state.json` | `cases`, each with `steps` and their expected answers, and sometimes `limits` that are smaller than the defaults |
| `errors.json` | like `state.json`, one case for each error of the table and one for `InvalidRecord`; the last step gets the `error` of the case |

A case starts at `2026-12-26T10:00:00Z` with no data. The owner is `did:plc:ana` unless a step names one. A `change` carries the whole record after it, in place of a patch.

| `do` | Step |
| --- | --- |
| `grant`, `revoke` | the owner gives (`record`, and `waiting` for imported access) or removes a grant |
| `item`, `delete` | the owner makes an item with its `files`, or deletes one |
| `upload`, `change`, `get` | a call, with its `expected` answer; bytes are base64 |
| `decide` | the owner accepts or refuses a waiting suggestion |
| `wait` | time passes, in `seconds` |
| `account` | the account is `moving` (changes are stopped) or `unavailable` |
| `stored` | whether the server still has the file |
