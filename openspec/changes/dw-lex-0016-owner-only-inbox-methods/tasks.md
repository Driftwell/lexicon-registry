# Tasks

## 1. Records

- [x] 1.1 Add `receivedCopy`, `deletedMarker`, `notice`, `senderDecision` and `senderRule` under `lexicons/org/example/layer/` (design.md, Records), with `status.json` (`stage-5`, `ready`), valid and invalid examples, `PROTECTED_TYPES`, the list in `docs/layer-records.md`, a first `docs/inbox.md` and its registry `DOCUMENTS` and `RULES` entries; verify with `bash scripts/checks.sh` up to the tests, then the protected-type, example and registry tests, including that grants, connect requests and change requests refuse each new type

## 2. Methods

- [x] 2.1 Add the five queries with their errors and descriptions (known sender on `listNotices`), with examples of requests, responses and errors, invalid ones too, `status.json` and `RULES` entries; verify with the lint and example checks
- [x] 2.2 Add `setSender`, `setSenderRule` and `deleteReceivedCopy` (description: final, no trash, no undo, other copies unaffected) in the same way; verify with the lint and example checks

## 3. Rule functions and vectors

- [x] 3.1 Add `src/inbox.ts` (design.md, Rule functions), exported; verify with tests of every permission and method, types from expired, item and collection grants, every placement and visibility case, addresses of another owner or type, and extra fields in notices and markers
- [x] 3.2 Add `scripts/vectors/inbox.mjs` and `vectors/inbox/`, with a signed received copy, and a test that runs every case and verifies the bundle; verify with `node scripts/generate-vectors.mjs --check`

## 4. Mock server and flows

- [x] 4.1 Add `test/inbox-mock.ts` (server and client, using `copy-mock.ts`) and `test/inbox-flow.test.ts`: list a stranger's request, accept, read a copy that verifies offline; paging and filter; decline, block and the vouch rule; first share records `accepted`; verify the tests pass
- [x] 4.2 Test deletion: repeat the notice with the same and a new `noticeId` and check `listShared`, nothing comes back and no stored data contains the text, delete twice, a new version arrives; verify the tests pass
- [x] 4.3 Test access: only `inboxRead` cannot delete or accept, only a message grant, another account, the owner, no token, a task copy outside the types, a waiting imported permission and a confirmed move; verify the tests pass

## 5. Documents

- [x] 5.1 Complete `docs/inbox.md`: who may call and order of checks, approved types, the eight methods, records, known senders and the vouch rule, accepting and preview, fetching and repeats, deletion and its limits, what a sender never learns, vectors; verify against the four specs and with the registry tests
- [x] 5.2 Update `docs/connect.md` (methods and types of each permission), `docs/layer-methods.md` (where the inbox methods are), `docs/move.md` (inbox procedures stop too), the package README (each `ts` block runs alone) and the root README; verify with `bash scripts/test-install.sh`

## 6. Release

- [x] 6.1 Add the changelog entries (types, exports, vectors, document, the longer protected list) under `## 0.12.0`, run `corepack pnpm run release 0.12.0` and `corepack pnpm run format`; verify `dist/` and `lexicons-released/`, then that `bash scripts/validate.sh` passes

## Verification fixes

- [ ] V.1 When a first share records a sender as `accepted`, move their requests notices to the inbox and fetch the waiting copies, as after `setSender`: say so in `docs/inbox.md` ("Known senders", "Accepting a stranger") and the `inbox-senders` spec, do it in `share` of `test/inbox-mock.ts`, and add a flow test (stranger's notice, then share: the notice is in `inbox`, not in `requests`, and the copy verifies); verify with `bash scripts/validate.sh`
- [ ] V.2 Correct the order of checks in `design.md` ("Method shapes") to the implemented one in `docs/inbox.md`: form, token, account and waiting permission, permission, move hold, data; verify with `openspec validate dw-lex-0016-owner-only-inbox-methods --strict`
