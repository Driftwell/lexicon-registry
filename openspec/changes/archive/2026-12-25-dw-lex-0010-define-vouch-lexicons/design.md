# Design

## Context

Checked while planning:

- `docs/reuse.md` already has rows for the five types, and `vouch` is already a status group.
- `l.query(...)` keeps the declared error names in `main.errors`. The client of `@atproto/lex` turns a 503 with a body into `XrpcResponseError` with `error`, `status` and `headers`.
- `scripts/lib/examples.mjs` and `scripts/write-consumer.mjs` know only the parts `params`, `input`, `output` and `message`, so an error example fails today.
- Vectors with hashes must be generated (`docs/conventions.md`).

## Goals / Non-Goals

**Goals:** the five Lexicons, the validity rule, the document, examples and vectors, a mock server and client test, release 0.4.0.

**Non-Goals:** the vouch service, an index, path finding, verification of real service tokens, publishing.

## Decisions

### Shapes
All five get group `vouch`, state `ready`. Records use key `tid`; `ignore` too.

- `person`: `subject` (did), `basis` (maxLength 64), `createdAt`, `expiresAt` (datetime).
- `getPaths`: `paths` (at most 100) of `#path { steps }` (1 to 2 items) of `#step { vouch, acceptance }`, both `strongRef`; `cursor` maxLength 1024. The voucher is the account in `vouch.uri`, so no DID is repeated. Errors `Forbidden`, `TemporarilyUnavailable`.
- `getCounts`: `accounts` (1 to 50 did); output `counts` (at most 50) of `#accountCount { account, count >= 0 }`, one for each requested entry, repeats included. Error `TemporarilyUnavailable`.
- A Lexicon cannot state HTTP statuses or headers, so 503, `Retry-After` and 403 are in the descriptions and the document.

### Rule function
`packages/lexicons/src/vouch.ts`:

- `checkVouch(vouch: {uri, cid, record}, acceptances: {uri, record}[], now: Date)` returns `'valid'`, `'malformed'`, `'self-vouch'`, `'too-long'`, `'not-yet-valid'`, `'expired'` or `'not-accepted'`, checked in that order. A named reason lets vectors show why a case fails. Alternative: a boolean.
- `vouchExpiryLimit(createdAt)` returns the latest allowed `expiresAt`, so the service does not repeat the leap-day rule.
- The voucher is the DID of `vouch.uri`. `malformed`: the URI is not a `vouch.person` record address with a DID, or a date does not parse. An acceptance counts only if its URI is a `vouch.accept` address in the subject's account. Type names come from the generated `$type`, imported by module path, so `set-namespace` keeps working.
- Like the other rules, it does not validate records or compute CIDs; the caller does (`recordCid`).
- Times are compared to the millisecond.

### Choices the task leaves open
- **Future `createdAt`:** more than 5 minutes ahead is `not-yet-valid`. The task lists four conditions; without this one, a date ahead gets around "at most one year".
- **No or bad token:** `getPaths` answers `Forbidden`, not `AuthenticationRequired`, following "everyone else gets the same `Forbidden` error". This includes a wrong audience or method.
- **Repeated chains:** the document says a service SHOULD return one path for each chain of accounts, with the vouches that expire last, and SHOULD list one-step paths first.

### Error examples
An `error` part, checked against `main.errors`, in `examples.mjs` and `write-consumer.mjs`, so that `Forbidden` and `TemporarilyUnavailable` are examples like the rest and appear on the site. Alternative: only in tests.

### Vectors
`scripts/vectors/vouch.mjs` builds `vouch/cases.json` with CIDs from `cidForLex`, not from the package's code. Cases: `name`, `now`, `vouch`, `acceptances`, `result`. Type names are written in one piece.

### Mock server and client
A test in `packages/lexicons/test/`, like `registry-queries.test.ts`: a `node:http` server with a readiness switch and a stub `Bearer <did>` in place of a verified token. The client maps the answer to a count or "cannot be loaded" and never turns an error into 0. Nothing of this is exported.

## Risks / Trade-offs

- [A 503 from a proxy has another error name] → the document says apps show "cannot be loaded" for any failed call, never zero.
- [Schema validation alone does not make a vouch count] → descriptions and document name the rule.
- [Site and search tests depend on which types and words exist] → run all tests, browser tests included.
