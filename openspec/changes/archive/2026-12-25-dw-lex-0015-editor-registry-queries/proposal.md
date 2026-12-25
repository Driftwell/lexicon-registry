# Proposal

**Task:** DW-LEX-0015 — Define the editor registry queries: searchEditors, getEditors and listEditorVersions

## Why

The services registry offers a public API to find editors, and the blog and layer server call it, so its Lexicons belong with the other shared ones. The spec says anyone can build such a registry but defines no query methods, so this is an addition (names, fields and limits chosen on 2026-12-24, changeable until publication).

## What Changes

- Three public XRPC queries without authentication in the group `registry`: `registry.searchEditors`, `registry.getEditors` and `registry.listEditorVersions` (under the namespace in `namespace.json`).
- A fourth Lexicon, `registry.defs`, holding the editor result that two queries share, with the `active` part as its own object.
- A rule function that refuses an editor result whose status and content do not agree, which the schema cannot express.
- `docs/registry-queries.md`, examples, vectors in `packages/lexicons/vectors/registry-editors/`, and a mock server and client test.
- The checks and the registry site learn about queries and definition-only Lexicons.
- Package release 0.2.0. Nothing is published to the network (DW-LEX-0025).

No existing type or path changes.

## Capabilities

### New Capabilities
- `editor-registry-queries`: the public queries by which apps find editors in a registry, what each returns, and what callers must check themselves.

### Modified Capabilities
- `registry-site`: the served rule and format documents include the registry queries document.

## Impact

- New: `lexicons/org/example/registry/`, `docs/registry-queries.md`, examples, vectors and their generator, a rule function and tests in `packages/lexicons/`.
- Changed: `lexicons/status.json`, `scripts/write-consumer.mjs` (assumes every type is a record or object), `apps/registry/src/{content,markdown}.ts`, `docs/reuse.md`, the package README, `README.md`, `CHANGELOG.md`, `dist/`, `lexicons-released/`, the package version.
- No new dependencies. No registry implementation: the queries are not served by `apps/registry/`.
