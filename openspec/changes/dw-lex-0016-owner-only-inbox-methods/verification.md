Result: FAIL

# Verification of dw-lex-0016-owner-only-inbox-methods (commit 306cc8b)

## Checks

- `openspec validate dw-lex-0016-owner-only-inbox-methods --strict`: passes.
- `bash scripts/validate.sh` in a fresh clone: passes, exit 0 (1638 tests in 69 files, 16 browser tests, the `dist/` comparison and the install check).
- All tasks in `tasks.md` have their Lexicons, functions, vectors, tests, documents and release in place.

## Problems

### 1. A sender who becomes known by a share keeps waiting in requests

`specs/inbox-senders`, "Accepting fetches what waited": on `accepted`, the layer SHALL move that sender's requests notices to the inbox and then fetch and store the waiting copies. "Sharing makes a sender known" also records `accepted`, but only `setSender` does the move and fetch (`packages/lexicons/test/inbox-mock.ts`: `share` calls `decide` and not `accept`).

Reproduced with a temporary test (removed afterwards): a stranger sends a `shared` notice, then the owner shares something with that account. Result:

- `listSenders`: the sender is `accepted`;
- `listNotices` (inbox): empty;
- `listNotices` with `folder: requests`: still holds the notice;
- `listReceivedCopies`: empty.

So a known sender is in the requests list, against the task's "all others go to requests". A repeat of the notice does not help, because it fetches nothing. `docs/inbox.md` does not say what happens to waiting notices on a first share ("Known senders" and "Accepting a stranger"), so a second layer server could do either. No test covers this case.

### 2. `design.md` gives another order of checks than the code

`design.md`, "Method shapes": form, imported permission waiting (`AccountUnavailable`), token and permission (`Forbidden`), move hold, data. `docs/inbox.md` and the mock check the token first, then the account and the waiting permission, then the permission. The implemented order is the sound one (the layer must know the caller to know whether its permission waits) and fits the specs; the design was not updated.

## Checked and found in order

- The eight methods, their permissions, errors and descriptions (final deletion on `deleteReceivedCopy`, known sender on `listNotices`).
- The five records, their protected-type entries and the refusal tests for grants, connect requests and change requests.
- Deletion: marker without content, no return by a repeated notice or `listShared`, deleting twice, a new version arriving.
- Access: reading only, grant only, another account, the owner, no or bad token, approved types, waiting import, confirmed move.
- Changelog, release 0.12.0, registry `DOCUMENTS` and `RULES` entries.

## Note, not a required fix

When a fetch fails (for example the sender's layer is down), the specs and `docs/inbox.md` give no later retry: a repeated notice fetches nothing, and `setSender` `accepted` again only looks at requests notices. The copy then arrives only through a new notice or a `listShared` check.
