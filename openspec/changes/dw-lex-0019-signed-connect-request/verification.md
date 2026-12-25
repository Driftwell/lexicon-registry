Result: PASS

# Verification of DW-LEX-0019 (commit e4323b4)

## Checks run
- `bash scripts/validate.sh` in a fresh clone of the repository: exit 0, "All checks passed" (831 unit tests, 16 browser tests, the install test with `@driftwell/lexicons` 0.6.0).
- `openspec validate dw-lex-0019-signed-connect-request`, also with `--strict`: valid.

## Tasks
All 10 tasks in `tasks.md` are done: the library and its export, the unit and flow tests, the generator and `vectors/connect/cases.json`, `docs/connect.md`, the served document and links, both READMEs, and release 0.6.0 with its changelog entry. `lexicons/` and `lexicons-released/` are unchanged.

## Specs and design
- `connect-request`, `connect-response` and `registry-site`: the code and documents match the requirements and scenarios.
- The vectors have a valid request with each algorithm, an unknown permission, and a case for each of the 16 refusal reasons, including every case the task lists.
- The order of the checks, `returnTo`, the one-time use and the limits match `design.md`.

No problem needs a fix.

## Notes (not failures)
- `docs/spec.md` names `AccountUnavailable` for imported access that waits for the owner. The change follows the task (`listGrants` shows nothing). DW-LEX-0012 should settle it.
- A `returnUri` may hold non-ASCII characters, and `buildConnectResponse` keeps them as written. A layer server that puts the result in an HTTP `Location` header should encode it first, for example with `new URL(address).href`. No spec requirement covers this.
- The refusal of a connect request by a layer's API is a rule in `docs/connect.md`, tested only with the mock layer. The API is in another project.
