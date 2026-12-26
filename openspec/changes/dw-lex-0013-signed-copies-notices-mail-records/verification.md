Result: FAIL

# Verification of dw-lex-0013-signed-copies-notices-mail-records

Third verification, after V.5 to V.7, of commit 97006ed. The signed copy problems are fixed. The writer checks of mail records and notices accept values that the specs forbid.

## Checks run

- `openspec validate dw-lex-0013-signed-copies-notices-mail-records --strict`: passes.
- `bash scripts/validate.sh` on a fresh local clone: passes (exit 0; 1368 tests, 16 browser tests, "All checks passed"), 26 min 35 s.
- `node scripts/generate-vectors.mjs --check`: exit 0. `node scripts/verify-signed-copy.mjs`: 50 cases match, 33 with identical signed bytes.
- 1472 mutations of a valid copy and its declaration: `verifySignedCopy` never throws and the second checker gives the same result for each.
- Mutations of a valid bundle: `verifyCopyBundle` never throws and accepts none of them.
- Mutations of a valid message, send record, message state and notice: the problem below.

All items in tasks.md are done.

## Problem: the mail and notice checks take some objects for text

The schema library reads an object whose members `/` and `bytes` are equal as a link, and accepts it where it expects text. `checkMessage`, `checkSendRecord`, `checkMessageState` and `checkNoticeRequest` rely on it.

Accepted as `valid`, although the field must be text:

- `checkNoticeRequest`: `event` as `{"/":1,"bytes":1,"content":"<200000 characters>"}`. So a notice can carry content; the `copy-notices` spec says it carries none and a field in another form is `InvalidRequest`.
- `checkMessage`: `text` as the same object, so the limit of 100,000 bytes does not apply.
- `checkMessage`: `subject` as `{"/":1,"bytes":1,"bcc":["did:plc:x"]}`. The `mail-records` spec forbids any hint of Bcc and requires the writer's check to refuse unlisted fields.

With a `toString` member as well (`{"/":1,"bytes":1,"toString":1}`) all four functions throw `TypeError: cid.toString is not a function` instead of returning `malformed`, for almost every text field. A server that answers a notice with `checkNoticeRequest` would fail with a server error on input from another server.

The apply step for V.5 to V.7 reported the `checkMessage` case as outside its tasks. It is inside this change: these functions and their specs are new here. `verifySignedCopy` already guards against the same quirk.

## Notes, no action needed here

- Other checks of the package that use the same schema library, from earlier changes, may behave the same way. Not tested; worth a separate task.
