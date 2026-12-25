# Tasks

## 1. Lexicon

- [x] 1.1 Add `lexicons/org/example/layer/confirmMove.json` (procedure, `owner`, input and output of the design, `AccountUnavailable`, descriptions with the authentication, the hold, "only `open: true`", HTTPS through the declaration only and never logging `moveId`), its `lexicons/status.json` entry (`stage-4`, `ready`) and a row in `RULES` pointing to a first `docs/move.md`, added to `DOCUMENTS`; verify with `node scripts/check-status.mjs`, `node scripts/lint-lexicons.mjs` and `corepack pnpm run build`
- [x] 1.2 Add examples under `packages/lexicons/examples/<namespace>.layer.confirmMove/`: valid `params`, `input`, both outputs and the error; invalid short `moveId`, missing `manifestCid`, output without `open`, undeclared error; verify with `test/examples.test.ts`

## 2. Rule functions

- [x] 2.1 Add `src/move.ts` with the limits, scope, move ID, `checkMoveRequest`, `readMoveAnswer` and `answerMove`, exported; verify with `test/move.test.ts`: each scenario of `move-confirmation` for form, answers and hold, including every error read as negative
- [x] 2.2 Add `checkMoveToken`, sharing the JWT decoding with `connect.ts`; verify with tests of each refusal (issuer is the new server, another owner, `aud`, `lxm`, `typ`, signature, expired, reused `jti`, a refused token not using up its ID) on both curves, and that the connect tests still pass
- [x] 2.3 Add `findMoveSource`, `takeOverDeclaration` and `renewDeclaration`; verify with tests: no declaration and no `service` give `recovery`, invalid and `http:` give `invalid`, old keys stay listed, `updatedAt` is later also with a clock that is behind

## 3. Vectors

- [x] 3.1 Add `scripts/vectors/move.mjs` and generate `vectors/move/` (`requests.json`, `auth.json`, `state.json` with every row the task lists, as steps and expected answers); verify with `test/move-vectors.test.ts` against the package functions and `node scripts/generate-vectors.mjs --check`

## 4. Flows

- [x] 4.1 Add `test/move-mock.ts` (PDS, old server, new server) and `test/move-flow.test.ts`: a complete move, cancel during a hold, cancel without a positive answer, a write arriving after `heldUntil` with the cancel before and after it, lost write answer, manifest mark, PDS down, and an import without `service` that makes no call, leaves access off and keeps the old keys
- [x] 4.2 Add crash cases: either server crashes after each stored step or message and continues; verify after every step that both never accept changes and a cancelled move never turns access on, and that the test fails if the freeze or the cancel write is taken out of the mock (try once, then restore)

## 5. Documents and release

- [x] 5.1 Complete `docs/move.md`: the whole protocol (roles, export manifest needs, finding the old server, token and scope, input, answers, errors, order of checks, hold, the new server's write, cancel, freeze, recovery, leaving, mark, logging, vectors); verify it against the two specs and exported names
- [x] 5.2 Link it from `docs/layer-records.md` (leaving, waiting for confirmation), `docs/layer-methods.md` and the root README, describe the functions in the package README (a `ts` block must run alone); verify with the registry tests and `bash scripts/test-install.sh`
- [x] 5.3 Add the changelog entries under `## 0.9.0` and run `corepack pnpm run release 0.9.0`; verify the version, the new exports in `dist/` and the Lexicon in `lexicons-released/`
- [x] 5.4 Run `corepack pnpm run format`, then verify `bash scripts/validate.sh` passes

## Verification fixes

- [x] 6.1 In `docs/move.md`, say what the old server does once it reads that the declaration names a new server it confirmed: the move has happened, it stops serving the account (not only changes), and it deletes the data after 30 days or when the owner asks (`docs/spec.md`, "Planned move"), without changing the declaration; reword "it stops" in step 2 of "Cancelling"; verify against the `planned-move` spec and with `bash scripts/validate.sh`
