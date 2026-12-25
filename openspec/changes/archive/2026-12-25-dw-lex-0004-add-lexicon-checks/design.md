# Design

## Context

`lexicons/` holds only `.gitkeep`, there are no vectors and no `lexicons-released/` (DW-LEX-0006 creates it). So every check must pass with nothing to check, and is proved on sample data in tests. `validate.sh` already runs `goat lex lint lexicons`.

Observed with the pinned tools on 2026-12-25:

- `goat lex lint` 0.2.11 exits non-zero on warnings; `--json` prints one object per finding (`file-path`, `nsid`, `lint-name`, `lint-level`).
- It reads every `.json` in a folder, so `lexicons/status.json` fails as a broken schema. `stageLexicons` would hand it to `lex build` too.
- It passes a `ref` to a missing type; `lex build` fails on it.
- Generated modules export `$safeValidate` for records, and `$params`, `$input`, `$output` for methods.

## Goals / Non-Goals

**Goals:** checks as small pure functions in `scripts/lib/` (problems in, list out), so that each is tested on temporary folders, as `lock.mjs` and `dist.mjs` are now.

**Non-Goals:** Lexicons of our own, spec fixtures (they arrive with their types), rule functions, type-name constants (DW-LEX-0006), the release command, publishing, any signing code of the product.

## Decisions

### Lexicon files and lint
One helper lists the Lexicons: every `.json` under `lexicons/` except the top-level `status.json`. Lint, staging, status and namespace checks all use it. `scripts/lint-lexicons.mjs` passes those files to `goat lex lint --json` (and does not call goat when there are none, since goat would then default to the folder). A non-zero exit with no parsed finding also fails. Exceptions are `[{ "nsid", "rule", "reason" }]` in `lint-exceptions.json`.

### Examples
A Vitest test calls a check that takes the Lexicon folder, the examples folder and the generated validators, so a sample case can pass in the `strongRef` validator. JSON is converted with `jsonToLex` (blobs, links) and validated strictly (`$safeValidate`, no defaults or coercion).

Layout: `<type>/valid/*.json` and `<type>/invalid/*.json` are values of `main`. For a query, procedure or subscription the file is an object with any of `params`, `input`, `output`, `message`. Other definitions use `valid/<def>/*.json`. A kind the check cannot validate (such as a permission set) fails with a message; the task that first needs one decides.

### Evolution
`goat lex breaking` compares with the network, so it cannot be used. Our comparison walks both JSON documents and allows only: description changes, `knownValues` changes, a new definition, a new optional property or parameter, a looser limit, a larger `enum`, a new ref in an open union, and a new method error. Everything else, including unknown keywords, is breaking. A list of forbidden changes was rejected: what it forgets passes, and publication cannot be undone.

`Breaking:` lines count only under `## Unreleased`; otherwise one old line would excuse that type for ever.

### Namespace
`set-namespace` takes all files from `git ls-files --cached --others --exclude-standard`, skips `docs/spec.md`, `CHANGELOG.md` and binary files, and replaces the dotted and slashed forms of the current value, bounded so that longer words do not match. It moves paths, then regenerates code, runs the vector generators, builds `dist/` and runs Prettier (longer names change line breaks). All refusals are checked before the first write.

Consequences:
- Archived OpenSpec changes are rewritten too, since the task allows the old name only in the two files.
- Text that must stay true after a change (README, specs, this change, `conventions.md`) says "the placeholder namespace" and does not spell it.
- The guard builds the placeholder from parts (`['org', 'example'].join('.')`), so the command does not rewrite it.
- Hand-written code reaches our generated types by module path, not through the top-level export named after the first namespace segment, which text replacement cannot follow.
- A `Breaking:` line not yet released keeps the old name. The command prints the types that have one, so that a line with the new name can be added.

### Vectors
`scripts/generate-vectors.mjs` runs each generator in `scripts/vectors/`; a generator returns the files of its topic. The check runs them again and compares bytes. None exist yet, so tests use a sample generator that signs with a fixed Ed25519 key (deterministic). Later generators must sign deterministically.

### One list of offline checks
The steps of `validate.sh` after the installs move to `scripts/checks.sh`, which `validate.sh` calls. The namespace test runs the same script in a temporary copy (`git init`, linked `node_modules` and `.tools/`), after planting a sample Lexicon, examples, status, released copy, vector generator and document. An environment variable makes the inner test run skip that one test.

## Risks / Trade-offs

- [The fail-closed comparison refuses a harmless change] → add it to the allowed list with a test.
- [The namespace test repeats the checks and adds a minute or so] → well within the limit of 60.
- [A later test or document spells the placeholder in a way replacement misses, such as split over lines] → the namespace test fails on leftovers; other spellings are not detected.
- [`published` types with no released copy fail] → release before publishing, which the task order already does.
