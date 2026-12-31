# Tasks

## 1. License files and their check

- [ ] 1.1 Download https://www.apache.org/licenses/LICENSE-2.0.txt into `LICENSE` and copy it to `packages/lexicons/LICENSE`; verify with `cmp` that both equal the download
- [ ] 1.2 Set `"license": "Apache-2.0"` in the three `package.json` files, keeping `"private": true`; verify with `git diff`
- [ ] 1.3 Add `scripts/check-license.mjs` with its logic in `scripts/lib/license.mjs` (manifests from `git ls-files`, both `LICENSE` files by SHA-256) and a step in `scripts/checks.sh`; add `tests/license.test.ts` for a missing or wrong field, and a missing or edited file, on temporary folders, and verify the tests and the script pass

## 2. Dependency check

- [ ] 2.1 Add the walk of runtime dependencies and the allowed-list evaluation of design.md to the same script; verify it passes on the repository and reports how many packages it checked (compare with `pnpm licenses list --prod`)
- [ ] 2.2 Extend `tests/license.test.ts` with temporary trees: disallowed transitive license, `OR`, `AND`, missing license, unresolved dependency and optional dependency, absent optional peer, ignored dev dependency; verify they pass

## 3. Notices, record and documentation

- [ ] 3.1 Add `packages/lexicons/THIRD-PARTY-NOTICES.md` and put it in `files`; add a test that each type in `lexicons.json` is covered by a namespace named there, and verify it passes
- [ ] 3.2 Make `scripts/test-install.sh` fail when the installed package lacks `LICENSE` or `THIRD-PARTY-NOTICES.md`; verify with `bash scripts/test-install.sh`
- [ ] 3.3 Write `docs/licenses.md` (date, distributed parts, allowed list, third-party Lexicons with sources, unusual and unclear cases, fixtures, OpenSpec notice, full package inventory); verify its package count against the lock file
- [ ] 3.4 README: add the "License" section (copyright line, third-party Lexicons keep their own licenses, fixtures not covered, links) and the DW-LEX-0002 decisions, update the placeholder sentence and the docs row of the layout table; `packages/lexicons/README.md`: name the license. Verify the links resolve
- [ ] 3.5 Add `LICENSE` to the registry `Dockerfile` and `.dockerignore`; verify by reading both (run `bash scripts/test-docker.sh` only if Docker is available, else report it as skipped)
- [ ] 3.6 Add the `## Unreleased` entry to `CHANGELOG.md` (license, `LICENSE` and notices in the package); verify it reads correctly

## 4. Whole repository

- [ ] 4.1 Run `bash scripts/validate.sh` once and verify it exits 0
