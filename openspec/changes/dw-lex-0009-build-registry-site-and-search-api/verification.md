Result: PASS

Verified on 2026-12-25 at commit d2b2243, the second verification. The first one, at 523ca53, failed on the handling of hostile network schemas; its two fixes (V.1, V.2) are done.

## Checks

- `bash scripts/validate.sh` on a fresh clone: exit 0, 356 tests and 16 browser tests passed, working tree clean afterwards.
- `openspec validate dw-lex-0009-build-registry-site-and-search-api --strict`: valid.
- `bash scripts/test-docker.sh` in the same clone: exit 0, the container returns the license statement first for "license".

## The fixes

- V.1: a schema nested more than 32 deep is refused without recursion. Tests cover 100,000 nested arrays and a wide array inside 3,000 nested ones: the page and the lookup answer 502 quickly, and our search still works. The spec, design and `docs/registry-site.md` record the limit.
- V.2: `accept`, `enum` and `knownValues` show only strings, numbers and booleans, with a test for each list.
- Further probes of the network page's rendering with schemas of about 190 to 240 KB (wide values near the depth limit, 10,000 fields, 20,000 definitions, a union of 60,000 references, wrongly typed parts): none threw, and each took under 0.3 s.

## Tasks, specs and design

All tasks in `tasks.md` are done. The code matches the specs and design as far as reviewed; this pass re-read the source of the network source, limits, routes, views and search, and relied on the first verification for the rest (the documented demo, a second browser install, changelog history and anchors).

## Minor, no fix task

`docs/registry-site.md` says the cache and the rate limit keep data for one minute. Both are swept once a minute, so an entry can stay in memory for up to about two minutes. It still expires, as the spec requires.
