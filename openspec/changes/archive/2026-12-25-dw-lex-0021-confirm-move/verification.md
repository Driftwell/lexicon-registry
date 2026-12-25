Result: PASS

The change matches its specs and design, and the gap of the last verification is fixed. `bash scripts/validate.sh` passed on a clean clone, but only on the second of two runs: some local-PDS tests time out intermittently (see below).

## Checks run

- `openspec validate dw-lex-0021-confirm-move --strict`: valid.
- All tasks in `tasks.md`, 6.1 included, are done.
- `bash scripts/validate.sh` on two fresh clones of HEAD (173d85e):
  - first run: **failed** in the test step, 1217 of 1218 tests passed;
  - second run: passed (1218 tests, 16 browser tests, committed `dist/` compare, install test), and the clone stayed clean.

## Task 6.1

`docs/move.md` has a new section "After a finished move": the old server stops serving the account (reads and changes), deletes the data after 30 days or earlier when the owner asks, and leaves the declaration unchanged. Step 2 of "Cancelling" points to it. This matches the `planned-move` spec and "Planned move" in `docs/spec.md`.

## Other changes since the last verification

`apps/registry/scripts/fake-source.mjs` closes each connection, and `tests/publish.test.ts` has longer timeouts. Both are test support outside this task; no assertion changed. No code, Lexicon or vector of the change differs from what the last verification checked.

## Intermittent timeouts, not fixed by this verification

In the failed run, `tests/namespace-copy.test.ts` ran the checks in a copy of the repository while the other tests ran, and local-PDS tests exceeded their time limits:

- outer run: the `afterAll` hook of `tests/network.test.ts` (10 s);
- in the copy: "names a record that it cannot delete" in `tests/check-records.test.ts` (30 s test limit);
- in the copy: "refuses a breaking change to a published type" in `tests/publish.test.ts`, where the 30 s limit of one request in `scripts/lib/network.mjs` ran out. The longer test timeouts do not reach this limit.

These tests and limits are not part of this change, and the same commit passed on the next run. The apply step also reported timeouts in earlier runs. The validator can therefore fail again before archiving. A separate task should make these tests reliable under load, for example by running the namespace copy test apart from the others.

## Notes, no fix required

- No test reaches the old server's `AccountUnavailable` path: in "waits while the PDS is down" the new server's own read fails first.
- The Lexicon description holds the main rules, not all seven of the task's list; the rest is in `docs/move.md`, as planned in task 1.1.
- The `AccountUnavailable` description of `requestChange` does not mention a confirmed move; `docs/layer-methods.md` does.
- `docs/spec.md` does not say when the 30 days start. `docs/move.md` lists them after the old server reads that the move happened.
