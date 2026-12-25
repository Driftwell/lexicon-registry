# Proposal: DW-LEX-0009 — Build the registry site and search API

## Why

A person about to define a new type should first see what exists, and should understand our Lexicons without reading JSON. Today `apps/registry/` is empty, so both mean reading files in the repository.

## What Changes

- A server-rendered site in `apps/registry/` with a page per Lexicon of ours (generated from the JSON, rules documents, examples, changelog and `lexicons/status.json`), pages for the rules and format documents in `docs/`, and a "Before you create" page.
- One search box: our Lexicons first, then network results from Lexicon Garden, each marked by whether its DNS authority publishes it, with a link to the source.
- A read-only JSON API: search, and one Lexicon by type name in the shape of `com.atproto.lexicon.resolveLexicon`.
- The network source sits behind one interface with a cache, a timeout and size limits. It is off unless `NETWORK_SEARCH` turns it on, and our Lexicons stay searchable when it is off, failing or silent.
- Request rate limits; no personal data or search history stored.
- A Dockerfile, `docs/registry-site.md`, and a separate script that builds the image and sends it a request.
- `bash scripts/validate.sh` also runs browser tests, so it installs a browser, without root.
- No publishing or deploying, and no service or editor listings.

## Capabilities

### New Capabilities
- `registry-site`: the pages that document our Lexicons and help a person decide before creating a type, and how the site runs.
- `registry-search`: search over our Lexicons and the network, the handling of the untrusted network source, and request limits.
- `registry-api`: the JSON endpoints for search and for one Lexicon.

### Modified Capabilities
- `repository-validation`: validation also runs browser tests and may fetch a browser and its system libraries, still without root.

## Impact

- New code in `apps/registry/` (TypeScript, Hono), with new dependencies: Hono, a Markdown renderer, Playwright and axe.
- `scripts/validate.sh`, `scripts/checks.sh`, `tsconfig.json`, `vitest.config.mjs`, `pnpm-lock.yaml`, `README.md`, `CHANGELOG.md`.
- No change to Lexicons or to the types package.
- DW-LEX-0008 (a person) checks Lexicon Garden's terms, turns `NETWORK_SEARCH` on and puts the site online.
