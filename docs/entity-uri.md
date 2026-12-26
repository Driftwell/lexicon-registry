# Private item addresses and versions

How a private item is addressed, how one version of an item is named, and how its CID is made. Every layer server, mail service and export MUST follow these rules. Names of our types are given without the prefix of our namespace (see `namespace.json`). [The spec](spec.md#where-data-lives) says where private items live. These rules were chosen on 2026-12-24 and can change until the types are published to the network.

The types package has a function for each rule that code can check. None of them uses the network.

## Address of a private item

```text
entity://<owner DID>/<type>/<key>
entity://did:plc:ana/net.sample.task/3lab2c
```

An address is `entity://`, a DID, `/`, a type, `/` and a key, and nothing else. There is no handle, query, fragment, trailing slash, space or empty part.

| Part | Rule |
| --- | --- |
| DID | The owner of the item. An AT Protocol DID of the method `plc` or `web`, in the normal form below, of at most 2048 characters |
| Type | An NSID by the AT Protocol syntax rules, with its domain part (all but the last part) in lowercase |
| Key | A record key by the AT Protocol rules: 1 to 512 of the letters `A-Z` and `a-z`, digits and `. - _ : ~`, and not `.` or `..` |

A layer makes a `tid` key by default.

The normal form of a DID:

- `did:plc:` is followed by lowercase base32 characters (`a-z`, `2-7`).
- `did:web:` is followed by a host name in lowercase, without a trailing dot. Its parts are letters, digits and inner hyphens, at most 63 characters each and 253 in all, and the last part starts with a letter, so an IP address is not a host name.
- A port is written `%3A` and a number from 1 to 65535 without a leading zero, as in `did:web:a.example%3A3000`. Port 443 is the default and is not written.
- No paths, and no other `%`.

The address names the owner, not the server. To find the server, read the owner's declaration.

### One spelling

One address has one spelling. Refuse anything that is not in normal form; never repair it, not even by changing case or decoding `%`. Two addresses name the same item only if their text is exactly the same, so compare them as text. Keys are case-sensitive, and so is the last part of a type.

Do not read these addresses with a general URL parser. The standard `URL` class of JavaScript fails on them, because the colons of a DID look like a port.

`parseEntityUri` gives the DID, type and key, or throws. `isEntityUri` answers yes or no. `formatEntityUri` makes an address from the three parts, and throws if a part is not in normal form.

## Reference to a version

`layer.defs#itemRef` points to one version of an item, private or public:

| Field | Required | Content |
| --- | --- | --- |
| `uri` | yes | `entity://<DID>/<type>/<key>` or `at://<DID>/<type>/<key>` |
| `cid` | yes | CID of the version |

The other definitions of `layer.defs`, `proposedGrant` and `signature`, belong to the [layer records](layer-records.md). `signedCopy`, `copyBundle` and its parts are in [signed copies](signed-copies.md).

Grants and change requests cover private and public items, so they use it. `com.atproto.repo.strongRef` cannot point to a private item, because its `uri` is an `at-uri`, which refuses `entity://`.

The schema can only say that `uri` is a URI, which also accepts text such as `entity:x`. A reader MUST also check it with `isItemUri`: an entity address, or `at://` followed by a DID, type and key under the same rules, so with no handle.

## No private addresses in public records

Public record types MUST NOT carry an `entity://` address, in an `itemRef` or in any other field. The address reveals the owner and the type of a private item. Public records keep using `com.atproto.repo.strongRef`.

## CID of a record

A version of a record is named by the CID of its content. Import checks every CID, so two servers MUST get the same one:

1. Encode the record as DAG-CBOR under the [AT Protocol data model](https://atproto.com/specs/data-model).
2. Hash those bytes with SHA-256.
3. Make a CIDv1 with the codec DAG-CBOR (`0x71`), written in base32 (it starts with `bafyrei`).

In the JSON form of a record, `{"$link": "..."}` is a link to a CID, `{"$bytes": "..."}` is bytes in base64, and a blob is an object with `$type` `blob`. They are encoded as a link, bytes and a map that holds a link, not as their JSON text. Map keys are ordered by the length of their UTF-8 bytes, then by those bytes, so the order of fields in the JSON does not matter. Strings are taken as they are, without Unicode normalization: `é` as one code point and `e` with a combining mark give two CIDs.

`recordCid` takes a record in its JSON form, or with decoded links and bytes, and gives the CID as text. A field whose value is `undefined` is left out, as `JSON.stringify` leaves it out.

### Values without a CID

Refuse these. Never change the value to make it fit.

- A record that is not an object.
- A number that is not a whole number from -(2^53-1) to 2^53-1. JavaScript cannot tell `1.0` from `1`, or `-0` from `0`, so these are the integers 1 and 0, and other languages MUST read them so.
- Text, in a value or a key, with a lone surrogate. Some encoders replace it with U+FFFD, which would give two records one CID.
- A key `__proto__`.
- A `$type` that is not text or is empty.
- A `$link` or `$bytes` object with another field or a bad value. A link is a CIDv1 of codec DAG-CBOR or raw, with SHA-256.
- A blob without exactly `$type`, `ref` (a link), `mimeType` (with a `/`) and `size` (a whole number, not negative).
- An array or object of more than 131072 entries, a key of more than 8192 bytes, or more than 256 levels of arrays and objects inside the record.
- A value that JSON cannot hold.

Read JSON text with duplicate keys as an error. A parsed object no longer shows them, so `recordCid` cannot: whoever reads raw JSON has to refuse them.

## Files

A record refers to a file with the normal `blob` type, which names the file by the hash of its bytes. How the files of private items are uploaded, read and removed is in [files of private items](files.md).

## Test vectors

In the types package, under `vectors/`. Each file is an object with a list, `cases`, and each case has a `name`.

| File | Each case |
| --- | --- |
| `entity-uri/cases.json` | `uri` and `valid`; a valid one also has `did`, `type` and `key` |
| `entity-uri/item-uri.json` | `uri` and `valid`, for the address of an `itemRef` |
| `cid/cases.json` | `record` in its JSON form, and either `cid` or `refused: true` |
