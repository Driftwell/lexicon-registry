# Proposal

**Task:** DW-LEX-0018, "Define the entity:// address, private references and version rules, with a parser".

## Why

Private items are addressed as `entity://<owner DID>/<type>/<key>`, but the spec gives one example and no rules. Every layer server, mail and exports must read an address and compute a version the same way: two spellings of one address could pass a permission check and reach another item. DW-LEX-0011 (layer records) waits on this.

## What Changes

- `docs/entity-uri.md`: the address rules and normal form, how a record's CID is made, files as `blob`, and that public record types MUST NOT carry an `entity://` address.
- The types package gains `parseEntityUri`, `formatEntityUri`, `isEntityUri`, `recordCid` and `isItemUri` (checks the address of an item reference), with no network calls.
- New Lexicon `org.example.layer.defs` with `itemRef` (`uri`, `cid`), group `stage-4`.
- Test vectors in `packages/lexicons/vectors/entity-uri/` and `vectors/cid/`.
- `@atproto/syntax` becomes a dependency of the package.
- Release 0.3.0. Only additions; nothing breaks.

## Capabilities

### New Capabilities

- `entity-address`: the one spelling of a private item's address, and parsing, formatting and checking it.
- `record-versions`: how the CID of a record is made, so that two implementations get the same one.
- `private-item-references`: the reference to one version of a private or public item, and keeping private addresses out of public records.

### Modified Capabilities

None.

## Impact

`lexicons/`, `lexicons-released/`, `packages/lexicons/` (source, `dist/`, examples, vectors, README, manifest), `pnpm-lock.yaml`, `scripts/vectors/`, `docs/`, the registry site's document list and rules map, `README.md`, `CHANGELOG.md`.
