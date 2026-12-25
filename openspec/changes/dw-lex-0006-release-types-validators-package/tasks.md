# Tasks

## 1. Package contents

- [ ] 1.1 Add the namespace-free re-export to `src/index.ts`; extend `test/package.test.ts` to validate a good and a bad license statement through `license.statement` and to compare its `$type` with `namespace.json`; verify the test and `tsc` pass after a build
- [ ] 1.2 Add `scripts/copy-lexicons.mjs`, call it from `build`, `checks.sh` and `set-namespace.mjs`, and add the `lexicons/*` and `vectors/*` exports and `vectors` to `files`; test that both import by package path and match the sources byte for byte; verify the tests, including the namespace copy test, pass
- [ ] 1.3 Start the images description with the draft note, rebuild, add an `Unreleased` changelog line, and verify the note is in `dist/` and the breaking-change check passes
- [ ] 1.4 Go through every exported rule function (license, statement, version, article, images, origin, homepage, proof address, read, sign, check) and add any missing failing-case unit test; verify `vitest run` passes

## 2. Release command

- [ ] 2.1 Add `scripts/lib/release.mjs`, `scripts/release.mjs`, the root `release` script and the version-section option of `evolutionProblems`; cover each scenario of the `package-release` spec in `tests/release.test.ts` on sample folders, including that a refusal changes no file
- [ ] 2.2 Document releasing and the version rules in `docs/conventions.md` and the root `README.md`; verify they match the command's behaviour and messages

## 3. Consumer guide and install test

- [ ] 3.1 Write `packages/lexicons/README.md` as the `lexicons-package` spec lists, with self-contained `ts` examples (license statement validation and a rule function), the compiler settings and the draft note; verify by 3.2
- [ ] 3.2 Add `scripts/test-install.sh` and its helper, call it from `validate.sh`, and update the script's header and the root `README.md`; verify it passes, that it sees an uncommitted change, leaves `git status` unchanged, and fails when `dist` is removed from `files` in a temporary edit that is then undone
- [ ] 3.3 Run `bash scripts/test-install.sh --load-only <commit>` with the current GitHub `main` from `git ls-remote`; record the commit and result for the final reply (if GitHub cannot be reached, record that and continue)

## 4. Release 0.1.0

- [ ] 4.1 Move the changelog entries under `## 0.1.0` with today's date, leave an empty `Unreleased`, add entries for the new exports, commands and guide, and add a test that the manifest version has a changelog section; verify it passes after 4.2
- [ ] 4.2 Run `corepack pnpm run release 0.1.0`; verify the version, `lexicons-released/` equal to `lexicons/`, a current `dist/`, and update the root `README.md` line that says `lexicons-released/` is not there yet
- [ ] 4.3 Run `bash scripts/validate.sh` on the finished working tree and on a fresh copy of its files without `node_modules`; verify both pass, including the install test that validates a license statement as the guide shows
