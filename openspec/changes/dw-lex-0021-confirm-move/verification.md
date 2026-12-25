Result: FAIL

One gap, in the protocol document. The code, Lexicon, vectors and tests otherwise match the specs and design.

## Checks run

- `openspec validate dw-lex-0021-confirm-move --strict`: valid.
- `bash scripts/validate.sh` on a fresh clone of HEAD: passed (1218 tests, 16 browser tests, committed `dist/` compare, install test), and the clone stayed clean. It takes over 20 minutes, about 16 of them in the test step (limit in CLAUDE.md: well under 60). A first run was cut off by the session's 20-minute limit on a command, with no failure up to then.

## To fix

**`docs/move.md` does not say what the old server does after a finished move.**

- The `planned-move` spec ("The old server accepts no changes after confirming") says that if the declaration names the new server, the move has happened and the old server **stops serving**. The document never says so. Its only wording is "the move has happened: it stops", in a step of "Cancelling", which reads as "the cancel stops". The section about reading the declaration from time to time only says "to learn that it has happened".
- `docs/spec.md` ("Planned move") also says that the old server deletes the data **after 30 days or when the owner asks**. "Leaving and finishing" gives no time.

The task asks for the whole protocol in this document, and task 5.1 checks it against the specs. A server written from it could keep serving reads of data that now changes elsewhere.

## Checked and matching

- Lexicon: `owner` parameter, the three required body fields, the flat output, `AccountUnavailable`; status `stage-4`; released copy, examples and `dist/`.
- `src/move.ts`: request form, reading an answer, the old server's decision and hold, cancel and freeze rules, token check, finding the old server, both declaration writes, `MOVE_SCOPE`.
- Vectors: every authentication and state row that the task lists, inputs, both outputs and errors.
- Mock and flows: cancel during a hold, late write before and after a cancel, a crash after each step, import without `service`, and two tests showing that the mock fails without the freeze or the cancel write.
- Registry site serves the document and shows it on the method's page; links, README files and changelog are in place; version 0.9.0.
- The existing `connect` code only moved to `jwt.ts` and `did-document.ts`, with the same behaviour; its tests pass.

## Notes, no fix required

- No test reaches the old server's `AccountUnavailable` path: in "waits while the PDS is down" the new server's own read fails first. The mock has the branch, and reading the error is covered by the vectors.
- The Lexicon description holds the main rules (authentication, hold, freeze, only `open: true`, finding the server, logging), not all seven of the task's list; the rest, such as the manifest mark, is in `docs/move.md`, as planned in task 1.1.
- The `AccountUnavailable` description of `requestChange` does not mention a confirmed move; `docs/layer-methods.md` does.
- `apps/registry/test/network.test.ts` raises a timeout for the healthy test source (outside this task); no assertion changed.
