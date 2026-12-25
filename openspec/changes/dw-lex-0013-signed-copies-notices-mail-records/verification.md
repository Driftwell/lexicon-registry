Result: FAIL

# Verification of dw-lex-0013-signed-copies-notices-mail-records

## Checks run

- `openspec validate dw-lex-0013-signed-copies-notices-mail-records --strict`: passes.
- `bash scripts/validate.sh` on a fresh local clone of the committed branch: passes (exit 0; 62 test files with 1336 tests, 16 browser tests, `dist/` comparison, install from a commit). It took about 34 minutes, inside the 60-minute budget.
- Read the Lexicons, sources, both documents, the second vector checker and the vector case names against the four specs, the design and the task. Ran probes comparing `verifySignedCopy` with `scripts/verify-signed-copy.mjs`.

All items in tasks.md are done, apart from the gaps below in 2.3 (exact steps in the document) and 2.4 (the independent check). No other gap was found in the `copy-bundles`, `copy-notices` or `mail-records` specs.

## Problems

The `signed-copies` spec requires that a program using only `docs/signed-copies.md` and general libraries gets the same results. The current vectors match, but the inputs below do not. In each case the package refuses the copy as intended or more strictly, and the second checker disagrees.

### 1. Declaration fields that the document says do not count

`docs/signed-copies.md` ("Checking a copy") lists `$type`, `createdAt` and `keys` for the `declaration` reason and says "Other fields of the declaration do not count". `verifySignedCopy` parses the whole declaration schema.

| Change to the declaration of the first vector | Package | Second checker |
| --- | --- | --- |
| `service: 5` | `declaration` | valid |
| `service` of 3000 characters | `declaration` | valid |
| `updatedAt: "junk"` | `declaration` | valid |
| 1001 entries in `keys` | `declaration` | valid |

This also goes against the task's "It uses only `keys`": an old copy stops verifying because of a field that the check should not use.

### 2. A `uri` that is no URI, or is too long

The document asks only for "`uri` a string" under `malformed`. The schema asks for a URI of at most 3072 characters.

| `uri` | Package | Second checker |
| --- | --- | --- |
| `x` | `malformed` | `owner` |
| longer than 3072 characters | `malformed` | `owner` |

### 3. Address rules of `entity://`

The package accepts only addresses in the normal form of `docs/entity-uri.md` (DID method `plc` or `web`, lowercase type domain, and so on). The second checker accepts any DID and any NSID. `signed-copies.md` links to that page but does not say that its normal form is part of the `owner` check.

| `owner`, also in `uri` | Package | Second checker |
| --- | --- | --- |
| `did:example:ana` | `owner` | passes the address check (`signature`) |
| `did:plc:ANA` | `owner` | passes the address check (`signature`) |
| `did:web:127.0.0.1` | `owner` | passes the address check (`signature`) |

## Notes, no action needed

- The raised time limit in `tests/namespace-copy.test.ts` (20 to 40 minutes) is outside the task list. The full run stays within budget.
