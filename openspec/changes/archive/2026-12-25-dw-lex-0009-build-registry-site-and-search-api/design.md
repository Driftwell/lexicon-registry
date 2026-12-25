# Design

## Context

- `apps/registry/` is empty; `apps/*` is already a pnpm workspace. The root runs type checks (`tsconfig.json`), Vitest and ESLint over listed paths.
- All six types of ours are `ready` or `draft` under the placeholder namespace; none is published, so the published view is exercised only with test data.
- Rules live in `docs/public-records.md` (one section per record), `docs/images.md` and `docs/address-proof.md`, with type names written without the namespace.
- Checked against Lexicon Garden on 2026-12-25 (read-only):
  - `GET /xrpc/com.atproto.lexicon.resolveLexicon` returns `{cid, uri, schema}`, or `{error, message}`.
  - The only XRPC listing method, `garden.lexicon.browse`, takes a name prefix. Search by description exists only as the `search_lexicons` tool of the read-only MCP endpoint (`POST /mcp`, no sign-in, no session needed), which answers with Markdown text: numbered items of name and kind, summary and AT-URI, inside a random tag. It has `keyword` and `semantic` modes, at most 20 results, queries of 2 to 256 characters, and by default only authoritative publishers (`include_non_authoritative`).
- On the build machine (Ubuntu 24.04) Playwright's headless Chromium does not start: several system libraries are missing. It did start after `apt-get download` and `dpkg -x` into a plain folder with `LD_LIBRARY_PATH`, without root.

## Goals / Non-Goals

**Goals:** a small server with no client scripts and no build step; every failure of the network source handled in one place; tests with no calls to real services.

**Non-Goals:** an own index, semantic search of our types, publishing, deploying, service or editor listings, TLS, access statistics.

## Decisions

### Run the TypeScript directly; data from the repository's files
Node 22.19 strips types, so `node apps/registry/src/server.ts` needs no build (`.ts` import extensions, erasable syntax only). Pages use `hono/html`, which escapes by default; no JSX. At start the server reads `lexicons/`, `status.json`, examples, `docs/` and `CHANGELOG.md` from a content root (default: the repository root; tests use temporary ones). The namespace comes from `namespace.json`, so `set-namespace` keeps working. Alternative: import the types package — it has no descriptions of rules or status, and nothing here validates records.

### Rules: an explicit map from type to document section
A table maps each type (name without namespace) to a document, or to headings in it (`license.statement` includes "License values"). A test fails if a type of ours has no entry or a heading is gone. Markdown is rendered with `markdown-it` with `html: false`, on our files only. Served documents are an allow list: `public-records`, `images`, `address-proof`, `conventions`, `reuse`.

### Version history
List entries under each `## ` heading of `CHANGELOG.md` that name the type. Match on `.<group>.<name>` as the end of a dotted name, because `set-namespace` leaves old names in the changelog.

### Search of ours
In memory. Every word must occur (ignoring case) in the type name, definition and field names, descriptions or known values. Score by place (name, then main description, then the rest), ties by name. The title of the type's rules (such as "License statement") is a place too, between the name and the description, and the scores of the words add up. Without it `license.copy` would come first for "license", since neither main description holds the word.

### Network source: one interface, Lexicon Garden over MCP search and XRPC resolve
```
search(query) -> [{nsid, kind, summary, uri, authoritative}]
resolve(nsid) -> {uri, cid, schema} | notFound
```
- Search uses `search_lexicons` in `keyword` mode, limit 20: the public way to search by description. `browse` cannot do that.
- To mark authority, ask twice in parallel, with and without `include_non_authoritative`; a result of the wider answer is authoritative when its URI is in the default one. The default answer's items are a subset, so they rank no lower there. Alternative: default only — nothing would ever be marked "no".
- Parse strictly: the expected header, then items numbered from 1, each a header line with a valid NSID, any number of summary lines and an `at://` URI ending in that NSID. Real answers have items without a summary and with line breaks in it, so three lines per item would refuse ordinary answers. Anything else is `unavailable`, never "no results".
- A summary could imitate items. In the default answer each NSID occurs once, and an imitation makes one occur twice (the forger's own header and URI then belong to different items), so duplicate NSIDs are refused there, and duplicate URIs in both. An authoritative result takes its kind and summary from the default answer. Invented items in the wider answer can only appear as not published by the authority.
- Source links are built from the validated DID and NSID: `https://lexicon.garden/lexicon/<did>/<nsid>`.
- A wrapper adds the timeout (`NETWORK_TIMEOUT_MS`, default 3000, covering the body), a size cap (`NETWORK_MAX_BYTES`, default 262144, counted while reading), a cache (60 s, 100 entries, successes only) and an outbound cap (60 calls a minute). Redirects are not followed.
- A resolved schema that nests objects and arrays more than 32 deep is `unavailable`. The size cap alone is not enough: writing a deep schema out as indented JSON overflows the stack or blocks the server for seconds.
- `NETWORK_SOURCE_URL` (default `https://lexicon.garden`) lets tests and the local demo point at a fake server that replays the samples.
- The User-Agent is a generic client name with no contact details.

A network Lexicon gets a page too (`/lexicons/<nsid>`, fields and escaped JSON), so it can be compared with ours. It is offered only for authoritative results, since resolving by name gives the authority's version.

### API paths
`/api/search` (no standard method exists for it) and `/xrpc/com.atproto.lexicon.resolveLexicon`, the standard path and shape. Unpublished types of ours have no record, so `uri` and `cid` are omitted although the Lexicon requires them; a 404 would make the lookup useless until DW-LEX-0007. Documented as the one difference.

### Limits and privacy
Fixed window per client (`RATE_LIMIT_PER_MINUTE`, default 60), keyed by a salted hash of the socket address, in memory, dropped after the window. `TRUST_PROXY=on` uses the last `X-Forwarded-For` entry. No access log. Headers: a CSP without scripts, `Referrer-Policy: no-referrer`, `nosniff`. The search page says, when network search is on, that the query is sent to Lexicon Garden.

### Settings
Also `PORT`, `HOST`, `CONTENT_ROOT` and `REPOSITORY_URL` (default the public repository), used for file links and the package install command, with `#<commit>` as a placeholder.

### Browser tests in validation
`@playwright/test` with headless Chromium and `@axe-core/playwright`, in `apps/registry/e2e/` (not picked up by Vitest). `validate.sh` calls `scripts/install-browser.mjs`: it puts the pinned browser in `.tools/`, runs `ldd`, and for missing libraries uses `apt-get download` + `dpkg -x` into `.tools/`. `checks.sh` then runs the tests offline. Alternatives: `playwright install --with-deps` needs root; Playwright's Docker image would make Docker a requirement of validation.

### Docker in its own script
`apps/registry/Dockerfile` (context: repository root, non-root user, production packages only) and `scripts/test-docker.sh`, which builds, starts, requests and removes. Not in `validate.sh`, which must not need Docker.

## Risks / Trade-offs

- [The MCP answer is prose and may change] → strict parser, contract tests on the samples, failure shows as "network results are missing". DW-LEX-0008 re-records before turning it on.
- [Terms may not allow this use] → off by default; a person checks.
- [Two upstream calls per search] → cache and outbound cap.
- [Missing library names differ between distributions] → a table with candidates per library; an unknown one fails with its name.
- [Behind a proxy all clients share one address] → `TRUST_PROXY`, documented.
- [Proxies may log GET query strings] → noted in `docs/registry-site.md`.
- [Recorded samples hold third parties' published descriptions in a public repo] → a few small public answers only.
