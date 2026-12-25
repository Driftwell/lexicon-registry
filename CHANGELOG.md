# Changelog

Changes to published paths and types.

## Unreleased

### Added

- The layout that other projects point to: `lexicons/`, `packages/lexicons/` with `dist/`, `examples/` and `vectors/`, `docs/` and `apps/registry/`.
- The package `@driftwell/lexicons` (working name, private), with the types and validator of `com.atproto.repo.strongRef` as `com.atproto.repo.strongRef`.
- `namespace.json` (the namespace of our types) and the command `pnpm run set-namespace <new>`.
- `lexicons/status.json`: the publishing group and state of each of our types.
- `lint-exceptions.json`, `docs/conventions.md` and the folder `scripts/vectors/` for test vector generators.
- Checks of our Lexicons: names and status, lint, examples, breaking changes against `lexicons-released/`, generated vectors. A publish guard in `scripts/lib/publish-guard.mjs`.
