# Design

## Context

Checked while planning, with the locked packages:

- `@atproto/syntax` 0.8.0 is only a transitive dependency. `isValidDid` is loose: it accepts `did:web:A.Example`, both `%3a` and `%3A`, `%2F`, `%41` and any method. `isValidNsid` accepts an uppercase domain part. `isValidRecordKey` matches the task's key rules.
- `@atproto/lex-cbor` `cidForLex` gives CIDv1, DAG-CBOR, SHA-256. It refuses floats and unsafe integers, but silently turns a lone surrogate into U+FFFD (two records, one CID), encodes a `Map` or class instance as a map, and drops `undefined` properties. Without conversion, `{"$link": ...}` is encoded as a map.
- `jsonToLex(value, { strict: true })` converts `$link`, `$bytes` and blobs, lets converted values pass, and refuses `__proto__`, bad `$type`, `$link` and blob shapes, floats, `NaN` and functions.
- `isValidUri` accepts entity addresses, and also `entity:x`.
- `docs/reuse.md` already has a `layer.defs` row. `write-consumer.mjs` already handles definition-only Lexicons.

## Goals / Non-Goals

**Goals:** the rules, parser, CID function, `itemRef`, vectors and release 0.3.0.

**Non-Goals:** layer records and methods (DW-LEX-0011), storage, resolving an owner's declaration, making TIDs, signing, publishing.

## Decisions

### Normal form is stricter than the syntax library
The AT Protocol syntax functions run first, then the narrower rules of `specs/entity-address`. Only `did:plc` and `did:web`, the two that AT Protocol and `docs/spec.md` use. A did:plc identifier is not held to 24 characters, so the spec's `did:plc:ana` stays valid. did:web paths are not supported by AT Protocol. `%3A443` is refused as a second spelling of the same server. Alternative: accept any DID that passes `isValidDid`; that leaves several spellings. Loosening later is compatible, tightening after publication is not.

### Parser shape
`src/entity-uri.ts`: `parseEntityUri(uri): { did, type, key }` throws `InvalidEntityUriError`; `isEntityUri(value: unknown)` returns a boolean; `formatEntityUri({ did, type, key })` validates each part and throws. It splits on `/` after the literal prefix `entity://`, with no `URL` class, decoding, trimming or case change. `src/item-uri.ts`: `isItemUri(value: unknown)` applies the same three-part check after `entity://` or `at://`; it does not use `AtUri`, which accepts handles and shorter forms.

### `recordCid`
`src/record-cid.ts`: `recordCid(record): Promise<string>`. First walk the input and refuse lone surrogates (keys and values, `String.prototype.isWellFormed` or an equivalent that the TypeScript `lib` allows) and objects that are not plain objects, arrays, `Uint8Array` or CID instances; then `jsonToLex` strict; refuse a top-level value that is not a plain object; then `cidForLex`. An `undefined` property is left out, as `JSON.stringify` does. No `$type` is required. JSON text `1.0` or `-0` is the integer, which JavaScript cannot tell apart; the document says so for other languages. Alternative: accept only decoded values; a caller passing stored JSON would then get a wrong CID without an error.

### Lexicon
`lexicons/org/example/layer/defs.json`, definition-only, with `itemRef`; status `stage-4`, `ready`. `maxLength` 3072 covers the longest allowed address (2048 DID, 317 type, 512 key, scheme and slashes). `entity:x` passes the schema, so it belongs in rule tests and vectors, not under `examples/*/invalid/`.

### Vectors
- `vectors/entity-uri/cases.json` (`name`, `uri`, `valid`, and `did`, `type`, `key` when valid) and `item-uri.json` (`name`, `uri`, `valid`). Written by hand: they hold no hashes.
- `vectors/cid/cases.json` (`name`, `record` in JSON form, and `cid` or `refused: true`), written by `scripts/vectors/cid.mjs` with `jsonToLex` and `cidForLex`.
- The test recomputes each CID with its own small DAG-CBOR encoder, `node:crypto` and base32, so the vectors do not merely repeat the library. It also pins one or two CIDs as literals, on records whose `$type` is outside our namespace.
- `set-namespace` renames our namespace in these files and regenerates the CIDs, so `docs/entity-uri.md` and the README state no CID of a record that holds our namespace.

### Document and site
`docs/entity-uri.md`, with a `#` title without a colon, joins `DOCUMENTS` and is the whole rules page of `layer.defs` in `RULES`.

## Risks / Trade-offs

- [A reader validates `itemRef` with the schema only] → the description and the document name `isItemUri`.
- [Some other DID method is wanted later] → allowed by a later, looser version; older parsers refuse it, which fails safe.
- [Text in the new type changes search results that site tests expect] → run all tests and browser tests; avoid words such as "human-made".
- [A parsed object cannot show duplicate JSON keys] → the document tells readers of raw JSON to refuse them; `recordCid` cannot.
