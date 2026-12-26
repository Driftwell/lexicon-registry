Result: FAIL

# Verification of dw-lex-0013-signed-copies-notices-mail-records

Second verification, after V.1 to V.4. What is left is narrow: unusual inputs on which the package and `docs/signed-copies.md` disagree. No ordinary copy is affected.

## Checks run

- `openspec validate dw-lex-0013-signed-copies-notices-mail-records --strict`: passes.
- `bash scripts/validate.sh` on a fresh local clone of the committed branch, Node.js 22.22.2: passes (exit 0, "All checks passed", install from a commit included). It took 26 min 39 s.
- `node scripts/verify-signed-copy.mjs`: 44 cases match, 32 with identical signed bytes. `node scripts/generate-vectors.mjs --check`: run, no failure reported.
- Compared `verifySignedCopy` with the second checker on 1581 generated inputs: 1570 agree. The 11 others come from the three problems below.
- The inputs of the first verification (V.1 to V.3) are covered by the added rules and vectors.
- Read the notice, mail and change request sources, their Lexicons and `docs/mail-records.md`: no gap found.

All items in tasks.md are done, except that V.4 ("close the other differences") is not complete.

## Problems

The `signed-copies` spec requires that a program using only `docs/signed-copies.md` and general libraries gets the same results.

### 1. `$bytes` with incomplete padding is accepted

The document says "Padding, if present, is complete". `recordCid({ v: { $bytes: "AA=" } })` gives the same CID as for `AA==`, and `signCopy` and `verifySignedCopy` accept such a record. The second checker refuses it as `malformed`. So the package can sign a copy that an implementation built from the document rejects. `AAA==`, `A=` and `AA===` are refused as they should be.

### 2. An object with equal `/` and `bytes` members is refused

`{"/": 1, "bytes": 1}` or `{"/": "a", "bytes": "a"}`, anywhere in the signed members, is a plain map by the document. The package refuses it (`Invalid $link object`, so `malformed`), because a library reads it as a link. The second checker accepts it.

### 3. `sig.value` forms

| `sig.value` | Package | Second checker |
| --- | --- | --- |
| `{"/": 1, "bytes": 1}`, not text | `signature` | `malformed` |
| text with a lone surrogate | `malformed` | `signature` |

Both refuse the copy; only the reason differs. The document says "Text of at most 1024 bytes".

## Notes, no action needed

- The raised time limit in `tests/namespace-copy.test.ts` (20 to 40 minutes) is outside the task list. The full run stays within the 60-minute budget.
