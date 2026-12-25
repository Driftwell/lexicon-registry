# Proposal: DW-LEX-0011 — Define the layer records: declaration, grant, change, suggestion, draft link and task (stage 4)

## Why

The layer server holds the main copy of private data, and its grants, history and waiting suggestions must move to another provider's server by export and import. No types for them exist yet, and DW-LEX-0012, 0019 and 0021 build on them.

## What Changes

- New records (group `stage-4`, state `ready`): `layer.declaration` (public), `layer.grant`, `layer.change`, `layer.suggestion`, `layer.publication`, and `task`. Names are under the namespace of `namespace.json`.
- New shared objects in `layer.defs`: `signature` and `proposedGrant`.
- Rule functions in the package: read a declaration and find a declared key; check a grant and give the access it really allows; one list of layer types that no grant or request may name; check that history, decided suggestions and publication links hold no content.
- `docs/layer-records.md` with the rules, served by the registry site.
- Vectors in `packages/lexicons/vectors/layer-records/`, examples of each type, and package release `0.5.0`.

## Capabilities

### New Capabilities

- `layer-declaration`: the public record that names an account's layer server and keys, and how to read it.
- `layer-grants`: grants, the access they give, and the protected layer types.
- `layer-history`: history records, waiting suggestions and draft links, and the content they must not keep.
- `task-record`: the minimal task type of the stage 4 checks.

### Modified Capabilities

- `registry-site`: the layer records document is one of the served documents.

## Impact

- New files in `lexicons/`, `packages/lexicons/{src,test,examples,vectors}/`, `scripts/vectors/` and `docs/`.
- Updates to `lexicons/status.json`, `lexicons-released/`, `dist/`, `CHANGELOG.md`, the READMEs and the document lists of `apps/registry`.
- Published paths and types are only added; nothing breaks. No new dependency. Nothing is published to the network (DW-LEX-0020).
