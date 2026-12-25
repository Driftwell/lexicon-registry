# Tasks

## 1. Namespace setting, status file and lint

- [x] 1.1 Add `namespace.json`, an empty `lexicons/status.json` and a shared Lexicon lister that leaves out the status file; use it in `scripts/lib/stage.mjs`. Verify with a stage test that the status file is not staged and `corepack pnpm run build` succeeds.
- [x] 1.2 Add the status and namespace checks (entries match Lexicons, groups, states, `uri`/`cid`, `id` inside the namespace and matching the path) and their command. Verify with tests for each failing case and for an empty folder.
- [x] 1.3 Add `lint-exceptions.json` and `scripts/lint-lexicons.mjs`. Verify with tests that run the pinned goat on sample files: unlisted warning fails, listed one passes, unused or reasonless exception fails, parse error fails, no files passes.

## 2. Examples

- [x] 2.1 Add the example check and its test over `packages/lexicons/examples/`, with the layout in the design. Verify with tests: missing valid or invalid kind, an invalid example that validates (with the `strongRef` validator), a rejected valid one, and unmatched files all fail.

## 3. Evolution rules

- [x] 3.1 Add the comparison of two Lexicon documents. Verify with sample pairs: adding an optional field passes; adding or removing a required field, changing a type, renaming a field, changing a closed union, tightening a limit and an unknown keyword change each fail.
- [x] 3.2 Add the repository check against `lexicons-released/` with status and `Unreleased` `Breaking:` lines, and its command. Verify with tests: the same breaking change passes for an unpublished type with a line and fails for a published one; a line under a released version does not count; removed type; published type without a released copy; no released folder.

## 4. Vectors and publish guard

- [x] 4.1 Add `scripts/generate-vectors.mjs` and the check that committed vectors match a fresh run. Verify with a sample signing generator: two runs give the same bytes, and an edited, added or removed file fails.
- [x] 4.2 Add the publish guard in `scripts/lib/`. Verify with tests that it refuses the placeholder namespace, a `draft` type, an unknown type and a type outside the namespace, and allows a `ready` type under another namespace.

## 5. Changing the namespace

- [x] 5.1 Add `scripts/set-namespace.mjs` and the `set-namespace` script in `package.json`. Verify with tests on sample folders that names and paths change, `docs/spec.md` and the changelog do not, and each refusal writes nothing.
- [x] 5.2 Make existing tests and documents safe for a change: neutral names in `tests/stage.test.ts` and `packages/lexicons/test/package.test.ts`, and wording in `README.md` and `docs/reuse.md` that stays true. Verify that the tests and `format:check` pass.
- [x] 5.3 Move the offline steps of `validate.sh` into `scripts/checks.sh` with the new checks added, and add the temporary-copy test from the design. Verify that with a second namespace no old dotted or path form is left outside the two files and `checks.sh` passes there.

## 6. Documents and final check

- [x] 6.1 Write `docs/conventions.md` (modelling rules from the Style Guide as listed in the task, each check, example layout, status file, spec examples becoming fixtures with real values, deterministic vectors, namespace rules for code). Verify each command it names runs as written.
- [x] 6.2 Update `README.md` (layout, adding a Lexicon, changing the namespace) and `CHANGELOG.md` (new paths, settings and command). Verify no statement contradicts the scripts.
- [x] 6.3 Run `bash scripts/validate.sh` on a clean copy of the working files and verify it exits 0, and that no file outside `docs/spec.md` and the changelog keeps the old name after a trial `set-namespace` on that copy.
