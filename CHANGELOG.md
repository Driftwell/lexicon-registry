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
- The records `org.example.license.statement`, `org.example.license.copy`, `org.example.content.origin` and `org.example.layer.editor` (group `stage-1`, state `ready`).
- The objects `org.example.content.images` (state `draft`) and `org.example.content.addressProof` (state `ready`).
- Exports of `@driftwell/lexicons`: the types and validators under `org.example`, and under `at.markpub` and `site.standard`; `isLicenseValue`, `ALL_RIGHTS_RESERVED`, `statementCounts`, `appliesToVersion`, `readOrigin`, `isArticleModified`, `matchImages`, `isHomepageUrl`, `ADDRESS_PROOF_PROPERTY`, `isProofAddress`, `readAddressProof`, `signAddressProof` and `checkAddressProof`, with their types.
- Third-party Lexicons: `at.markpub.markdown`, `at.markpub.text`, `site.standard.document`, `site.standard.publication`, `site.standard.theme.basic`, `site.standard.theme.color` and `com.atproto.label.defs`.
- Test vectors in `packages/lexicons/vectors/address-proof/`.
- `docs/public-records.md`, `docs/images.md` and `docs/address-proof.md`.
