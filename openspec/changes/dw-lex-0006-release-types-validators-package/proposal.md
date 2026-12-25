# Proposal

DW-LEX-0006 — Release the types and validators package, installable from this public repo

## Why

The blog, vouch, layer, mail and service registry projects need one shared definition of the stage 1 types, installed from a commit of this repository because they cannot use npm yet. The package builds today, but it has no version, raw JSON, namespace-free names, consumer guide, release command or install test.

## What Changes

- `@driftwell/lexicons` also exports our types and validators without the namespace (`license`, `content`, `layer`), so consumer code never writes it. Existing exports stay.
- The build copies our Lexicon JSON into `dist/lexicons/`. It and `vectors/` can be imported from the package.
- `org.example.content.images` says in its description that it is a draft.
- New `packages/lexicons/README.md` for consumers.
- New `pnpm run release <version>`: checks the changelog entry and breaking changes, sets the version, builds, and copies `lexicons/` to `lexicons-released/`. It does not push, tag or publish.
- New `scripts/test-install.sh`, run by `scripts/validate.sh`: installs the package from a git commit into an empty TypeScript project.
- Version `0.1.0` is released and recorded in `CHANGELOG.md`.

The rule functions from DW-LEX-0005 are already exported and tested; this change only fills gaps in their failing-case tests.

Out of scope: publishing to npm (`"private": true` stays), publishing Lexicons to the network, choosing the namespace or final package name, and tags or CI release jobs.

## Capabilities

### New Capabilities

- `package-release`: how a version of the package is released in the repository.

### Modified Capabilities

- `lexicons-package`: namespace-free exports, importable raw Lexicons and vectors, consumer guide, installation from a commit.
- `repository-validation`: validation also installs the package from a commit into an empty project.
- `article-images`: the images object states that it is a draft.

## Impact

- Published paths: new exports `license`, `content`, `layer`, `./lexicons/*` and `./vectors/*`; nothing removed.
- Code: `packages/lexicons/` (manifest, `src/index.ts`, `dist/`, README), `scripts/` (release, copy, install test, `validate.sh`, `checks.sh`, `set-namespace.mjs`), `tests/`.
- Files: `lexicons-released/` appears; `CHANGELOG.md`, `README.md`, `docs/conventions.md`.
- No new runtime dependency.
