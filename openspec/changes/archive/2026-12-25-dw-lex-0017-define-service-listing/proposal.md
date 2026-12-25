# Proposal

**Task:** DW-LEX-0017 — Define the service listing record and its queries

## Why

The services registry should also list whole services (blog, vouch, mail, layer providers). The spec defines no record for this, so this is an addition (decided 2026-12-24): a public record in the operator's own account, plus a proof that the operator controls the website. Field names can change until publication.

## What Changes

- A public record `registry.service` (under the namespace in `namespace.json`) that points to the operator's `community.lexicon.app.profile` or `entry` record.
- Public queries `registry.searchServices` and `registry.getServices`, with a service result added to `registry.defs`.
- `community.lexicon.app.profile`, `entry` and `defs` installed with `lex install` into `third-party-lexicons/` and locked. Referenced, never copied.
- Rule functions for what the schema cannot say. The layer declaration and the service record share one rule for the `service` value.
- `docs/service-listing.md` with the proof rules, examples, vectors in `packages/lexicons/vectors/registry-services/`, and a mock server and client test.
- Package release 0.8.0. Nothing is published to the network (DW-LEX-0025).

No published type changes in a breaking way, and no existing path changes. The additions to `registry.defs` are new definitions.

## Capabilities

### New Capabilities
- `service-listing`: the record by which an operator lists a service, its rules, and the proof that the operator controls the website.
- `service-registry-queries`: the public queries by which apps find services in a registry, and what each result holds.

### Modified Capabilities
- `registry-site`: the served rule and format documents include the service listing document.

## Impact

- New: the three Lexicons, third-party Lexicons and lock entries, `docs/service-listing.md`, examples, vectors and their generator, rule functions and tests in `packages/lexicons/`.
- Changed: `registry.defs`, `lexicons/status.json`, the editor vector generator (it would otherwise pick up the service examples), `apps/registry/src/{content,markdown}.ts`, `docs/registry-queries.md`, `docs/reuse.md` if needed, both READMEs, `CHANGELOG.md`, `dist/`, `lexicons-released/`, the package version.
- The package's generated code gains the `community` types. No new npm dependencies. The queries are not served by `apps/registry/`, and no proof checker is built.
