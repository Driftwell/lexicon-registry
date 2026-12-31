# Proposal

**DW-LEX-0026 — Add the Apache-2.0 license, after checking the dependencies' licenses**

## Why

The repository is public but has no license, so nobody has permission to reuse the Lexicons or the types package. David decided on Apache-2.0 (DW-LEX-0002).

## What Changes

- The license check the task asks for first was done while planning (see design.md). Nothing distributed blocks Apache-2.0.
- Add the official Apache-2.0 text as `LICENSE` at the root and in `packages/lexicons`.
- Set `"license": "Apache-2.0"` in every `package.json`; `"private": true` stays.
- Ship the notices of the third-party Lexicons with the types package, whose generated code is made from them.
- Write the result of the check in `docs/licenses.md`.
- README: a "License" section with the copyright line, what Apache-2.0 does not cover, and the decisions of DW-LEX-0002.
- The validator fails when a manifest or `LICENSE` file is missing the license, or a distributed dependency has a license outside an allowed list.
- The registry site's image carries `LICENSE`.

Not in this change: renaming the namespace (DW-LEX-0007). The repository keeps `org.example`.

## Capabilities

### New Capabilities

- `licensing`: the license of the repository and the package, third-party notices, and the checks that keep them true.

### Modified Capabilities

None.

## Impact

- New: `LICENSE`, `packages/lexicons/LICENSE`, `packages/lexicons/THIRD-PARTY-NOTICES.md`, `docs/licenses.md`, a check script with tests.
- Changed: three `package.json` files, `scripts/checks.sh`, `scripts/test-install.sh`, `apps/registry/Dockerfile`, `.dockerignore`, `README.md`, `CHANGELOG.md`.
- The installed package gains two files. No types, paths or exports change. No new dependencies.
