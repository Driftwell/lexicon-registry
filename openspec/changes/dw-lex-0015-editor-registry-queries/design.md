# Design

## Context

Lexicons so far are four records and two objects. Checked while planning, with the locked `@atproto/lex`:

- A query module exports `main`, `$params`, `$output` and `$lxm`, with no `$type` or `$safeValidate`. A definitions-only module exports its definitions and `$nsid`.
- `scripts/write-consumer.mjs` (run by `test-install.sh`) asserts `$type` and `$safeValidate` for every Lexicon and requires a top-level valid example, so it fails on both kinds. The example check already handles methods (`params`, `output`) and named definitions.
- Lexicon objects are open: unknown fields pass.
- The client does not check query parameters before sending; the server has to (`$params.fromURLSearchParams` does, and applies the `limit` default).
- `docs/reuse.md` already has rows for the three queries.

## Goals / Non-Goals

**Goals:** the schemas, their rules and tests, and release 0.2.0.

**Non-Goals:** serving the queries from `apps/registry/`, indexing editor records, moderation, service listings (DW-LEX-0017), publishing (DW-LEX-0025).

## Decisions

### Shared shapes in `registry.defs`
`defs#editorResult`, `defs#activeEditor` and `defs#editorBundle`; `listEditorVersions#version` stays local. The Style Guide puts shared definitions in a `defs` Lexicon, and a published path cannot be moved. Alternative: define them inside `getEditors`, which avoids tooling changes but ties search to another method's file. DW-LEX-0025 must publish `defs` with the three queries.

All four get group `registry`, state `ready`.

### Shapes and limits
- `editorResult`: `uri` (at-uri), `status`, optional `active` (ref), optional `reason` (maxLength 64).
- `activeEditor`: `cid`, `publisher` (did), `handle`?, `name`, `version`, `collections`, `bodyFormats`?, `description`?, `homepage`?, `bundle`, `bundleCheck`, `firstSeenAt`, `updatedAt`. Limits of record fields are those of `layer.editor`. `handle` is absent when it cannot be verified.
- `version`: `cid`, `version`, `bundleCid`, `bundleSize`, `collections`, `seenAt`, `bundleChangedWithoutVersion`, `collectionsChanged`.
- Parameters: `q` maxLength 256, `cursor` maxLength 1024. Output lists are named `editors` and `versions`; `listEditorVersions` also returns `uri`.
- Open sets use `knownValues`. `firstSeenAt` and `updatedAt` are the registry's times.
- Order of `searchEditors`: newest first seen first, with or without filters. How `q` matches name and description is the registry's choice.

### A rule function, not a schema trick
`isEditorResultConsistent(result)` in `packages/lexicons/src/registry.ts`: `active` status needs `active` and no `reason`; any other status refuses `active` and every property named like a field of `activeEditor`. Other unknown properties stay allowed, so later fields do not break it. The separate `active` object keeps record text in one typed place, but no schema can refuse a stray `name` or tie `status` to `active`. So the "hidden with a name" case is in the rule tests and vectors, not under `examples/*/invalid/`, which the schema alone must refuse. Alternative: a union of two result objects; both would still be open.

### History only for active editors
The task does not say what `listEditorVersions` answers for other statuses. Version texts and collections are record text, so it returns `EditorNotAvailable` (also for unknown addresses); `getEditors` gives the status. Allowing more later is compatible.

### Generated vectors
`scripts/vectors/registry-editors.mjs` builds `cases.json` from the example files plus the rule cases, so examples and vectors cannot drift and `set-namespace` regenerates them. Each case: `name`, `type`, `part` (`params`, `output` or a definition), `valid`, `refusedBy` (`schema` or `rule`, when invalid), `value`.

### Install test by Lexicon kind
`write-consumer.mjs` picks checks by the type of `main`: records and objects as now; queries assert `$lxm` and validate each example part; definition-only Lexicons assert `$nsid` and validate the examples in `valid/<def>/` and `invalid/<def>/`.

## Risks / Trade-offs

- [A consumer validates with the schema only] → the descriptions and the document name the rule function.
- [Fields change before publication] → allowed, with a `Breaking:` line and a higher middle number.
- [Site or search tests depend on which types exist] → run all tests and the browser tests; keep new descriptions free of words those searches expect only once, such as "human-made".
