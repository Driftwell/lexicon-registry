# Tasks

## 1. Local test network

- [ ] 1.1 Add `@atproto/dev-env` 0.7.28 (exact) as a root dev dependency, allow the `better-sqlite3` build in `pnpm-workspace.yaml`, and add `tests/network.ts` (PLC, PDS, accounts, fake DNS). Verify a smoke test writes and reads a record, `corepack pnpm run typecheck` passes, and the registry `Dockerfile` install (`--prod --filter`) still needs nothing new
- [ ] 1.2 Add `scripts/lib/network.mjs` (`resolveTxt`, handle/DID/PDS resolution, loopback test, XRPC requests whose errors hold no password or token). Verify with tests against the local network, including a handle that does not agree with its DID document

## 2. Publishing

- [ ] 2.1 Add `scripts/lib/publish.mjs` up to the dry run: selection, test mode, list of `<nsid>@<CID>`, and every refusal of the `lexicon-publishing` spec. Verify one test per refusal (placeholder, draft, lint, breaking change to a published type, DNS missing, DNS other account, unreleased content, test mode rules), each leaving account and files unchanged
- [ ] 2.2 Add the confirmed write with `applyWrites` and the status record, and `scripts/publish-lexicons.mjs` with a `package.json` script. Verify tests: publish a group in a test namespace and read it back with equal CIDs; wrong, partial and stale lists; rerun writes nothing; refused write changes nothing; the script run as a process never prints the password, also on a failed login

## 3. Checking published types

- [ ] 3.1 Add `scripts/lib/check-published.mjs`, `scripts/check-published.mjs` and a `package.json` script. Verify tests: publish then check passes; change one file and it fails naming the type; missing DNS, other account and deleted record fail; nothing published passes; no file or record changes
- [ ] 3.2 Make the repository checks hold after a publication: `tests/namespace-copy.test.ts` resets `published` entries in its copy before `set-namespace`, then marks every non-draft type `published` with `uri` and `cid` and runs `scripts/checks.sh` again. Verify it passes, fixing any other test that assumes a state

## 4. Record check

- [ ] 4.1 Add `scripts/lib/check-records.mjs`, `scripts/check-records.mjs` and a `package.json` script. Verify tests: passes on the local PDS, reports each `validationStatus` and leaves no record; an injected failure mid-run also leaves none and keeps unrelated records; missing settings, one account twice and the placeholder on a non-local server write nothing; output holds no password

## 5. Documents

- [ ] 5.1 Write `docs/publishing.md`: namespace, `set-namespace` and release, account and app password, DNS TXT records per group (stage 1 `license`, `content`, `layer`; `vouch`; `registry`; stage 4 `layer` and the namespace itself; stage 5 none yet), dry run, approval, publish, commit of `status.json`, `check-published` from another machine and on a schedule, `lex install` check, undoing a mistake, per-stage checklist. Verify the DNS names against `status.json` and that its commands run as written against the local network where they can
- [ ] 5.2 Write `docs/check-template.md` from the structure of `check-records`, link both from `README.md`, update "Publishing" in `docs/conventions.md`, and add an `Unreleased` entry in `CHANGELOG.md`. Verify links resolve and `corepack pnpm run format:check` passes

## 6. Integration

- [ ] 6.1 Run `bash scripts/validate.sh` on a clean clone of the finished tree and verify it passes, with `dist/` unchanged and the network tests included
