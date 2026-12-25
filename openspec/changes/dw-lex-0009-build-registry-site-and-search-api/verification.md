Result: FAIL

Verified on 2026-12-25 at commit 523ca53. One problem, in the handling of untrusted network schemas.

## Problem: a hostile network schema crashes its page and can stall the server

`resolve` in `apps/registry/src/garden.ts` checks the answer's size, `uri`, `cid`, `schema.id` and `schema.lexicon`, but nothing else about its shape. Reproduced with a local fake source and `NETWORK_SEARCH=on`:

| Schema (all under `NETWORK_MAX_BYTES`) | `/lexicons/<nsid>` | `resolveLexicon` |
| --- | --- | --- |
| 105 bytes, `"enum": [{"toString": 1, "valueOf": 1}]` | 500 (`TypeError`) | 200 |
| 200 KB, arrays nested 100,000 deep | 500 (`RangeError`) | 500 (`RangeError`) |
| 206 KB, 100,000 numbers inside 3,000 nested arrays | 500 (`RangeError`) after 13.8 s | 200 |

- The `TypeError` comes from `values.map(String)` in `limitsOf` (`src/lexicon.ts`).
- The `RangeError`s come from `JSON.stringify`. In the page, `json()` (`src/views.ts`) indents the whole value before cutting it at `MAX_JSON`, so indentation multiplies the size far past the byte limit.
- The 13.8 s is synchronous work, so the server answers nobody else meanwhile, including searches of our own Lexicons. The cache holds the source's answer, not the page, so each request repeats the work.

This goes against the task's "treat all network schemas as untrusted text: ... limit their size", the requirement "Network answers are untrusted", and the design's aim that every failure of the source is handled in one place. It needs `NETWORK_SEARCH=on`, which is off by default, so it should be fixed before DW-LEX-0008 turns it on.

## What passed

- `bash scripts/validate.sh` on a fresh clone: exit 0, 351 tests and 16 browser tests passed, working tree clean afterwards.
- `openspec validate` (also with `--strict`): valid.
- `bash scripts/test-docker.sh`: exit 0, the container returns the license statement first for "license".
- A second run of `scripts/install-browser.mjs` in that clone succeeded and printed no download.
- The documented demo with recorded results works; `/docs/spec` answers 404.
- All six types have changelog history and examples; no broken anchor in the served documents or rules sections.
- A request with a bad `Host` header or a broken escape put no search text into the server's output.
- All tasks in `tasks.md` are done as described. Apart from the problem above, the code matches the specs and design as far as reviewed. The search parser's refusal of forged items holds for an authoritative publisher.

## Minor, no fix task

`docs/registry-site.md` says the cache and the rate limit keep data for one minute. Both are swept once a minute, so an entry can stay in memory for up to about two minutes. It still expires, as the spec requires.
