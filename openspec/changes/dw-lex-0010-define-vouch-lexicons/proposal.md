# DW-LEX-0010: Define the vouch Lexicons, vouch.getPaths and the public vouch count (stage 3)

## Why

The vouch service writes vouch records into people's accounts, and any other service may read them. It and its callers need shared types, and one set of rules that decides which vouches count (section "Vouches" in `docs/spec.md`).

## What Changes

- New Lexicons in group `vouch`: records `vouch.person` and `vouch.accept`, the private item `vouch.ignore`, and the queries `vouch.getPaths` (only the viewer may ask) and `vouch.getCounts` (public).
- Both queries have the error `TemporarilyUnavailable`, so that an index being rebuilt is never read as "no vouches".
- Rule functions in the types package for whether a vouch is valid, with generated vectors in `packages/lexicons/vectors/vouch/`.
- `docs/vouches.md`, served by the registry site at `/docs/vouches`.
- Examples of a method may show one of its errors (`error` part), checked against the errors the Lexicon declares.
- Release 0.4.0 of the types package.

Not in scope: the vouch service, indexing, real service authentication and publishing to the network (DW-LEX-0025).

## Capabilities

### New Capabilities

- `vouch-records`: the vouch, acceptance and ignore records, and the rules for which vouches count.
- `vouch-queries`: `getPaths` and `getCounts`, who may call them and what they never reveal.

### Modified Capabilities

- `lexicon-checks`: examples of methods can show declared errors.
- `registry-site`: the vouch rules document is served.

## Impact

- New published paths under `lexicons/org/example/vouch/`, `packages/lexicons/vectors/vouch/` and `docs/vouches.md`; new exports of the package. All additions; nothing breaks.
- `scripts/lib/examples.mjs`, `scripts/write-consumer.mjs`, a new vector generator, `apps/registry/src/{content,markdown}.ts`, both READMEs, `CHANGELOG.md`.
- No new dependency.
