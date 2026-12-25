# Design

## Context

- `scripts/lib/` already has `assertPublishable` (every publishing command must call it first), `lintProblems`, `evolutionProblems`, `breakingChanges`, `readStatus` and `readNamespace`. The types package's committed `dist/` has the validators, rule functions and `recordCid`.
- Stage 1 holds the `draft` type `content.images`. DW-LEX-0007 publishes stage 1 without it, after `set-namespace` and a release.
- Probed on 2026-12-25, outside the repository: `TestPlc` and `TestPds` of `@atproto/dev-env` 0.7.28 start in about 0.5 s on Node 22; an account can be made and records written, with `validationStatus: "unknown"` for types the PDS does not know.
- Probed too: `goat lex publish` works against the local PDS with `--plc-host` and `--skip-dns-check`, but does its own DNS lookups with the system resolver.
- `tests/namespace-copy.test.ts` runs `set-namespace` on a copy of the repository. `set-namespace` refuses once a type is `published`, so this test would break `validate.sh` after the first real publication.

## Goals / Non-Goals

**Goals:** the same code path in tests and in the real run; no network beyond the local machine in tests.

**Non-Goals:** publishing anything real; unpublish tooling (documented only, with `goat`); a scheduled job for `check-published` (DW-LEX-0007, step 6); verifying repository signatures or proofs.

## Decisions

### Write with XRPC, not `goat lex publish`
The script writes with `com.atproto.repo.applyWrites` (atomic, with `swapCommit`), using `fetch`. `goat lex publish` does not fit: its DNS lookups cannot be replaced, so tests would have to skip its checks and run another path than the person; it skips changed records silently without `--update`; and it gives no URI or CID to record. `goat` still does the lint, and `publishing.md` uses `goat lex resolve` as an independent check afterwards.

### One module for DNS and identity
`scripts/lib/network.mjs` holds the single `resolveTxt` function (default `node:dns/promises`) and resolution of handle → DID → DID document → PDS. Both are parameters of the library functions. The identity directory is `LEXICON_PLC_URL`, default `https://plc.directory`. Handles resolve by `_atproto.` TXT, then `https://<handle>/.well-known/atproto-did`, and must agree with `alsoKnownAs`. Outside test mode, the PDS must be `https:`.

### Thin CLIs over library functions
`publish-lexicons.mjs`, `check-published.mjs` and `check-records.mjs` parse arguments and environment and call `scripts/lib/{publish,check-published,check-records}.mjs`, which take `root`, `env`, `resolveTxt` and an output function. Most tests call the library; each script also has one run as a process. For that, `LEXICON_TEST_DNS` names a JSON file of fake answers. It is read only in test mode (`--test`) by publish and check-published, and by check-records only when its PDS is local.

### Settings
`LEXICON_ACCOUNT` (handle or DID), `LEXICON_PASSWORD` (app password; only with `--confirm`), `LEXICON_PLC_URL`. The PDS comes from the account's DID document. For check-records: `LEXICON_CHECK_PDS`, `LEXICON_CHECK_A_ACCOUNT`, `_A_PASSWORD`, `_B_ACCOUNT`, `_B_PASSWORD`.

### The confirmed list
Items are `<nsid>@<CID>`, sorted and joined by commas, passed as `--confirm <list>`. The CID is `recordCid` of the record to be written (`$type` plus the file), so the approval covers names and versions, and equals the CID that the PDS returns. Types whose record is already equal stay in the list and are only recorded, which also repairs a run that stopped before writing the status.

### Order of checks
Select (group drafts skipped) → test-mode rules → `assertPublishable` → released copy equal → `lintProblems` (any problem refuses) → `evolutionProblems` → resolve account → DNS for each type's authority → read present records and apply `breakingChanges` to those of published types or with an existing record → compare the list → log in (the session DID must be the resolved one) → `applyWrites` → write `status.json` with two-space JSON, which Prettier accepts. A selected type that refers to one of ours that is neither selected nor published gets a warning, not a refusal.

### Test mode
`--test` requires a namespace starting with `test.` and loopback PDS and PLC hosts, checked before any request. Without `--test`, such a namespace is refused. `.test` is a reserved domain, so even a stray lookup reaches nobody. Tests use a sample folder with a few Lexicons, `status.json`, `namespace.json`, the released copy and `lint-exceptions.json`; `goat` comes from the real repository.

### Local network in the normal tests
`tests/network.ts` starts `TestPlc` and `TestPds`, creates accounts and gives fake DNS. It is fast enough, so the tests run in `vitest run` and there is no `scripts/test-network.sh`. If the types of `@atproto/dev-env` fail our strict type check, import it in that one file through a small typed wrapper; do not turn on `skipLibCheck`.

### check-records
Uses the repository's namespace through the built package. A writes the document, statement, tag and editor record (bundle: a few bytes of a real zip, uploaded with `uploadBlob`); B writes its own `site.standard.document` as the copy, then the copy record. Reading is unauthenticated `getRecord` and `getBlob`. "Changed" is the record's `modified`, confirmed with `isArticleModified` on both articles. Every created URI is remembered at once and deleted in `finally`, and on SIGINT and SIGTERM.

## Risks / Trade-offs

- [`applyWrites` and `goat` could encode a record differently] → the test compares the returned CID with `recordCid`, and resolves with `goat`-independent code.
- [dev-env adds many packages, with `npm audit` findings] → development only; pinned; not in the types package or the registry image (`--prod`).
- [`better-sqlite3` needs its build script] → allow only it in `pnpm-workspace.yaml`; verified by a clean `validate.sh`.
- [A real PDS may differ from the local one] → `check-records` and the dry run run against the real one before anything public (DW-LEX-0014, DW-LEX-0007).
- [A killed process cannot clean up] → the check prints each URI as it creates it.
