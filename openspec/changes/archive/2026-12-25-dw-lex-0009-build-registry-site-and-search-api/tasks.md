# Tasks

## 1. Setup

- [x] 1.1 Create the `apps/registry` package (pinned `hono`, `@hono/node-server`, `markdown-it`, run with `node src/server.ts`), include its `src`, `test` and `e2e` in `tsconfig.json` and its tests in `vitest.config.mjs`, update the lockfile; verify `bash scripts/validate.sh` still passes
- [x] 1.2 Add the settings loader (all settings of design.md, with defaults); verify with tests of the defaults and of an invalid value of each setting

## 2. Our Lexicons

- [x] 2.1 Load types, status, examples, changelog history and rules sections from a content root; verify with tests on the repository (every type has rules, third-party types are absent) and on a temporary root with a published type
- [x] 2.2 Implement search over our types; verify tests that "license" gives the license statement first and that a word found only in a description matches

## 3. Site

- [x] 3.1 Add the layout, stylesheet, security headers, home list and type pages (fields, rules, examples, history, state, install commands, JSON); verify page tests for a published and an unpublished type and that HTML in a test schema is shown as text
- [x] 3.2 Add the document pages and "Before you create"; verify tests that the five documents render, `spec.md` is not served and links to it lead to the repository
- [x] 3.3 Add the search page for our results, with publisher mark and source link; verify page tests for "license", an empty query and no matches

## 4. Network source

- [x] 4.1 Add `apps/registry/scripts/record-samples.mjs` (read-only calls, generic User-Agent) and record samples of keyword search (both authority modes, one with no results) and of resolve (found, not found) into `test/fixtures/`, kept out of Prettier; if the service is unreachable, build them from `llms.txt` and say so in the files; verify the files parse as JSON and name their origin and date
- [x] 4.2 Implement the source interface and the Lexicon Garden adapter (strict parser, authority marking, resolve); verify contract tests on the samples, including a forged item in a summary and an unreadable answer
- [x] 4.3 Add timeout, size cap, cache and outbound cap; verify tests against a local fake server that fails, never answers, redirects and answers too much, and that a repeated search asks once
- [x] 4.4 Merge network results into the search page and add network type pages; verify tests with the source off (no request made), ok, failing and silent, deduplication, marks, and HTML in network text shown as text

## 5. API and limits

- [x] 5.1 Add `/api/search` and `/xrpc/com.atproto.lexicon.resolveLexicon`; verify tests for every scenario of the `registry-api` spec, with the source off, failing and silent
- [x] 5.2 Add the per-client rate limit; verify tests of 429, window expiry, `TRUST_PROXY`, no cookie, and no query or address in the server's output

## 6. Browser tests and container

- [x] 6.1 Add `scripts/install-browser.mjs` (browser and missing libraries into `.tools/`, no root) to `validate.sh`; verify it on this machine from an empty `.tools/` and that a second run downloads nothing
- [x] 6.2 Add Playwright tests in `apps/registry/e2e/` (keyboard, 360-pixel screen, axe on each kind of page, search and compare with recorded results through a fake source) and run them from `checks.sh`; verify they pass
- [x] 6.3 Add the Dockerfile, `.dockerignore` and `scripts/test-docker.sh`; verify the script builds the image and gets our license statement from the search API

## 7. Documentation and final check

- [x] 7.1 Write `docs/registry-site.md` (settings, running, a local demo with recorded results, privacy, the difference from `resolveLexicon`, the Docker script), update `README.md` (layout, validation needs, slow scripts) and add the new paths to `CHANGELOG.md` under Unreleased; verify the documented run and demo commands work as written
- [x] 7.2 Run `bash scripts/validate.sh` from a clean clone of the working files, without `.tools/` or `node_modules/`; verify it exits 0 and `packages/lexicons/dist/` is unchanged

## Verification fixes

- [x] V.1 Make a hostile network schema harmless: in `gardenSource.resolve`, treat a schema nested deeper than a fixed limit (such as 32, checked without recursion) as `Unavailable`, so the page and the API answer 502; verify tests with 100,000 nested arrays and with a wide array inside 3,000 nested ones, both under `NETWORK_MAX_BYTES`, that each answers quickly and our search still works
- [x] V.2 Make `limitsOf` in `src/lexicon.ts` show only strings, numbers and booleans from `accept`, `enum` and `knownValues`; verify a test that a network schema with `{"toString": 1, "valueOf": 1}` in such a list gets a page with status 200
