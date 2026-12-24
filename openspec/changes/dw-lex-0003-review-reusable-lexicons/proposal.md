# Proposal

**Task:** DW-LEX-0003 — Review published Lexicons to reuse before defining our own

## Why

The spec says "Reuse a published Lexicon before creating one", and first searches found close matches for several of our types. The repository needs a record of why we define our own types and what we reuse, before later tasks define them.

## What Changes

- Add `docs/reuse.md` with:
  - one row per planned Lexicon, including vouches, with a verdict (`reuse`, `define our own` or `for David to confirm`), the reason, and the URI and CID of each candidate schema read;
  - the published types we reference as they are;
  - the list "For David to confirm", with a recommendation for each entry (it may be empty).
- Link the document from `README.md`.

No Lexicon, code, dependency or published path changes, so there is no `CHANGELOG.md` entry. Choosing to switch to a published type is out of scope: the default stays "define our own".

## Capabilities

### New Capabilities

None. This is research and documentation, so the change sets `skip_specs: true`.

### Modified Capabilities

None.

## Impact

- Files: `docs/reuse.md` (new), `README.md` (one link).
- Later tasks that define Lexicons read `docs/reuse.md`.
- Reads public data from Lexicon Garden while the document is written. `bash scripts/validate.sh` gains no network dependency.
