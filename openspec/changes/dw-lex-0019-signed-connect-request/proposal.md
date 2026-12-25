# Proposal: DW-LEX-0019 — Define the signed /connect request and its response

## Why

A service gets access to private data by sending the person to their layer's `/connect` page with a signed request. Any service must work with any layer server, and the spec lists the contents but no exact format. A weak format could let a site ask in another service's name or take over the return visit.

## What Changes

- `docs/connect.md` defines the format: finding the page, the request JWT (`typ` `connect-request+jwt`), the checks of the layer, the response, and asking again.
- The types package gets functions to find the page, make a request, check it with a reason for each refusal, and build and read the response. None uses the network.
- Vectors in `packages/lexicons/vectors/connect/`, with a generator in `scripts/vectors/`.
- Package release `0.6.0`, with a changelog entry. Only additions: no published path or type changes.
- The registry site serves `docs/connect.md`.

Not in scope: the `/connect` page (layer server project), `listGrants` (DW-LEX-0012), the inbox methods behind the owner-only permissions (DW-LEX-0016), and publishing (DW-LEX-0020).

## Capabilities

### New Capabilities

- `connect-request`: how a service finds the page and makes a signed request, and how a layer checks it.
- `connect-response`: the return visit to the service, and asking again.

### Modified Capabilities

- `registry-site`: the connect document is one of the served documents.

## Impact

- New: `docs/connect.md`, `packages/lexicons/src/connect*.ts`, tests, vectors, `scripts/vectors/connect.mjs`.
- Updated: `packages/lexicons/src/index.ts`, `dist/`, the package version, `CHANGELOG.md`, both READMEs, `apps/registry`.
- No new dependency and no Lexicon change. `@atproto/crypto` and `@atproto/syntax` are already dependencies of the package.
