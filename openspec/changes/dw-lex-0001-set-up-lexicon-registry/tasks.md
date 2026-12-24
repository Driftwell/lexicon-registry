# Tasks

## 1. Workspace

- [x] 1.1 Add the root `package.json` (`private`, `engines` Node >=22.19, `packageManager` pnpm 10.34.10), `pnpm-workspace.yaml`, `.nvmrc`, `.gitignore` (`node_modules/`, `.tools/`, `.build/`, `packages/lexicons/src/generated/`; never `dist/`), `.gitattributes`, and the dependencies pinned as in design.md. Verify `corepack pnpm install` creates `pnpm-lock.yaml` and a second run with `--frozen-lockfile` passes
- [x] 1.2 Add the strict base `tsconfig.json`, ESLint, Prettier and Vitest config, and `.gitkeep` files in `lexicons/`, `apps/registry/`, `packages/lexicons/examples/` and `packages/lexicons/vectors/`. Verify ESLint and the Prettier check pass and `git status` shows the folders

## 2. Third-party Lexicons and package

- [x] 2.1 Run `lex install com.atproto.repo.strongRef` into `third-party-lexicons/` with `lexicons.json`. Add the lock check script (entries and files match, then `lex install --ci`) with tests on temporary copies: unchanged passes; edited, missing and unlisted files fail and leave the manifest unchanged
- [x] 2.2 Add `packages/lexicons/` (`@driftwell/lexicons`, `private`, `exports`, `files`, `@atproto/lex` as a normal dependency, no lifecycle scripts), the code generation script and `src/index.ts`, and a `build` script. Build and keep `dist/`. Test through the package's exports that the strongRef validator accepts a valid value and rejects a missing or malformed field, that the manifest is private with no lifecycle or `workspace:` entries, and that the duplicate-path guard of code generation fails
- [x] 2.3 Add the compare script for `dist/` (including ignored files) with tests: identical passes; an edited, added or removed file fails and is named; an ignored file fails. Verify two builds give identical files

## 3. Validation script and documents

- [x] 3.1 Add the `goat` download script (pinned version and checksums, `.tools/`, Linux only) with tests that a matching archive is accepted and a wrong checksum fails before anything is unpacked or run, using local files
- [x] 3.2 Add `scripts/validate.sh` with the steps and order in design.md, including one trivial unit test in the test run. Verify `bash scripts/validate.sh` exits 0
- [x] 3.3 Write `README.md` (what the repo owns, layout, how to add a Lexicon and rebuild, how to run the checks, `org.example.*` is a placeholder that MUST NOT be published), add `CHANGELOG.md` with the new paths and package, and add a commands section to `CLAUDE.md` without changing existing text. Verify each README command runs as written, `docs/spec.md` is unchanged and no personal data was added

## 4. Integration checks

- [x] 4.1 Copy the files git would commit (`git ls-files -co --exclude-standard`) into a fresh temporary git repo, commit there, and verify `bash scripts/validate.sh` passes with no `node_modules/` or `.tools/`, leaving `git status` clean
- [x] 4.2 In that copy, edit a file in `dist/` by hand and verify `bash scripts/validate.sh` fails and names it
