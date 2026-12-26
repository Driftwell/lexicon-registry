Result: PASS

# Verification of dw-lex-0013-signed-copies-notices-mail-records

Fourth verification, after V.8, of commit 58fc5fc. V.8 is fixed. No requirement or scenario of the change's specs was found to fail.

## Checks run

- `openspec validate dw-lex-0013-signed-copies-notices-mail-records --strict`: passes.
- `bash scripts/validate.sh` on a fresh local clone: passes (exit 0; 1408 tests, 16 browser tests, "All checks passed"), 19 min 15 s.
- All items in tasks.md are checked. For V.8 the guard, its tests and the new vectors are in the commit.
- V.8 probe: 1134 altered messages, send records, message states and notices, with link-like and other wrong values at every position. None of the four checks threw, and no text field accepted an object. Unlisted fields are refused in messages and notices; send records and states accept them, which the specs allow.
- Altered bundle vectors: `verifyCopyBundle` did not throw.
- The signed copy and bundle code did not change in V.8, so the comparison with the second checker from the third verification was not repeated (the vector checks are part of `validate.sh`).

## Follow-up, not blocking

`findNoticeTarget` throws `TypeError: cid.toString is not a function`, instead of returning `invalid`, when the recipient's declaration holds `{"/":1,"bytes":1,"toString":1}` as `service`, `createdAt`, `keys[].key` or `keys[].validFrom`. The declaration comes from another account's server, so a sender's server should not rely on the function returning.

Why it does not fail this change: the `copy-notices` scenario "Invalid declaration" asks that no server is contacted, and a throw contacts none. The cause is `readDeclaration`, added by DW-LEX-0011. Suggested: a separate task that guards `readDeclaration` and checks the other schema checks of earlier changes for the same library behavior (only `readDeclaration`, through `findNoticeTarget`, was probed here).
