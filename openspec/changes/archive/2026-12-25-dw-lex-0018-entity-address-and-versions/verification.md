Result: PASS

# Verification of DW-LEX-0018

## Checks

- `openspec validate dw-lex-0018-entity-address-and-versions --strict`: valid.
- `bash scripts/validate.sh` on a fresh clone of HEAD: all checks passed (563 tests, 16 browser tests, test vectors, `dist/` comparison, install from a commit).
- `lexicons-released/` is equal to `lexicons/`. The package version is 0.3.0.

## Tasks, specs and design

- All 10 tasks in `tasks.md` are done.
- The requirements and scenarios of `entity-address`, `record-versions` and `private-item-references` are met by the code, `docs/entity-uri.md`, the examples, the vectors and the tests. The code matches the design.
- Extra probes against the built package: the size and nesting limits in the document hold at their boundaries (131072 entries, 8192-byte keys, 256 levels); malformed `$link`, `$bytes`, `$type` and blob values are refused; `-0` and `0` give one CID; an address with a trailing line break or an overlong DID is refused.

## Findings

No problems to fix.

Note: `docs/spec.md` has no `itemRef` and no detailed address or CID rules. They come from the task, which records the later decision.
