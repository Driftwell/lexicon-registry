# Design

## Context

`packages/lexicons/` already has committed `dist/`, a single `.` export, `files: ["dist"]`, npm-only dependencies and no install scripts. `build` is generate, clean, `tsc`. `checks.sh` builds into `.build/dist` and compares it with `dist/`; `set-namespace.mjs` cleans `dist/` and runs `tsc` itself. `lexicons-released/` does not exist yet.

Tried on 2026-12-25 with pnpm 10.34.10:

- Installing from a temporary `git+file://` repository and from GitHub `main` (`1e37be7`) works, and both load.
- A consumer that type-checks with `skipLibCheck: false` fails inside `@atproto/*` declarations with the default or `es2022`-only `lib`. It passes with `lib: ["esnext", "dom", "dom.iterable"]`, or with `skipLibCheck: true`.

## Goals / Non-Goals

**Goals:** a `0.1.0` that a consumer can use from a commit; later releases are one command; new Lexicons need no hand edits to exports, copies or the install test beyond examples.

**Non-Goals:** see proposal.md. Also no namespace-free names for third-party types, and no automatic check that an added optional field raised the middle number.

## Decisions

**Namespace-free names by re-export.** `src/index.ts` adds `export * from './generated/org/example.js'`, giving `license.statement.$safeParse`, `.$type` and the type `license.statement.Main`. New groups appear by themselves, `set-namespace` rewrites the path, and a clash with `com`, `at` or `site` is a compile error. Alternative: a generated `TYPES` map; it duplicates `$type` and gives no validators.

**Raw JSON is a build step.** `scripts/copy-lexicons.mjs <outDir>` copies the Lexicons of `lexicons/` (not `status.json`, not third-party ones, which belong to their owners) to `<outDir>/lexicons/`. It runs in `build`, in `checks.sh` before the comparison, and in `set-namespace.mjs`, so the existing `dist/` check covers it. Exports add `./lexicons/*` → `./dist/lexicons/*` and `./vectors/*` → `./vectors/*`; `files` adds `vectors`.

**Release command** (`scripts/release.mjs`, logic in `scripts/lib/release.mjs`, build passed in so tests need no real build):

1. Check everything first: version form and order, changelog section `## <version>` (a date may follow), breaking changes.
2. Set the version, build, and restore the manifest if the build fails.
3. Replace `lexicons-released/` with a copy of `lexicons/`, `status.json` included.

The person or session moves the `Unreleased` entries under the version heading before running it. Step 1 is needed because copying the Lexicons would otherwise accept any change silently. It reuses `evolutionProblems`, which gets an option to also read the `Breaking:` lines of one version section; validation itself keeps reading only `Unreleased`.

**Install test** (`scripts/test-install.sh [--load-only] [<commit>]`, with a Node helper that writes the consumer files):

- Without a commit: copy `git ls-files --cached --others --exclude-standard` (skipping deleted files) into a temporary repository and commit there with a fixed identity and no signing or hooks.
- With a commit: install from `github:Driftwell/lexicon-registry`.
- The consumer pins `packageManager`, TypeScript, `@atproto/lex` and `@atproto/crypto` to this repository's versions, uses strict `nodenext`, the `lib` above and `skipLibCheck: false`.
- The type list comes from the installed `dist/lexicons/`; the helper strips the namespace in `namespace.json` to write code like a consumer's. Each type's `main` examples must be accepted (valid) or rejected (invalid). One vector file and one Lexicon are imported by package path.
- Every `ts` code block of the package README is compiled and run too, so each must be self-contained.
- It is called by `validate.sh`, not `checks.sh`, because it needs the npm registry.

**Draft note** goes at the start of the images description. A description change is compatible.

## Risks / Trade-offs

- [The released copy blocks a second `release 0.1.0` if a Lexicon changes during this task] → release last; to redo it before commit, delete `lexicons-released/` and set the version back to `0.0.0`.
- [A consumer's stricter `lib` breaks type-checking] → the README states the two settings that work.
- [Blob fields in JSON need `jsonToLex`] → the README says to add `@atproto/lex` at the package's version.
- [The GitHub run uses local examples against another commit] → the full run is for commits that match the checkout; older ones use `--load-only`.
