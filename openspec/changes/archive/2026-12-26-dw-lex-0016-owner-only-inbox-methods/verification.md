Result: PASS

# Verification of dw-lex-0016-owner-only-inbox-methods (commit dc514d4)

## Checks

- `openspec validate dw-lex-0016-owner-only-inbox-methods --strict`: passes.
- `bash scripts/validate.sh` in a fresh clone: passes, exit 0 (1639 tests in 69 files, 16 browser tests, the `dist/` comparison and the install check).
- All 13 tasks in `tasks.md` are done.

## Earlier findings, both fixed

1. A first share now moves the sender's requests notices to the inbox and fetches the waiting copies. `docs/inbox.md` and the `inbox-senders` spec say so, `share` in `test/inbox-mock.ts` does it, and a flow test checks the folder and verifies the stored copy.
2. The order of checks in `design.md` now matches `docs/inbox.md` and the mock.

## Checked and found in order

- The eight methods: names, inputs, outputs, errors and descriptions; the released copies equal the sources.
- The five records, their protected-type entries and the refusal tests for grants, connect requests and change requests.
- The rule functions against the four specs, and the flow tests for access, approved types, decisions, the sender rule, deletion and a confirmed move.
- Documents, changelog, release 0.12.0 and the registry `DOCUMENTS` and `RULES` entries.

## Notes, no fix required

- When a fetch fails (for example the sender's layer is down), the specs and `docs/inbox.md` give no later retry: a repeated notice fetches nothing, and `setSender` `accepted` again only looks at requests notices. The copy then arrives only through a new notice or a `listShared` check.
- The tests took about 13 minutes on this machine, within the 60-minute limit for `validate.sh`.
