# The registry site

A small site and JSON API in `apps/registry/`. It documents our Lexicons and searches them first, then the network. It has no database and no client scripts. It is not online yet.

## Run it

Needs Node.js 22.19 or later. From the repository root:

```sh
corepack pnpm install
node apps/registry/src/server.ts
```

Then open `http://127.0.0.1:3000`. The server reads the repository's files at start, so restart it after changing them.

### With recorded network results

To try network results without calling Lexicon Garden, replay the recorded samples. In one terminal:

```sh
node apps/registry/scripts/fake-source.mjs 3001
```

In another:

```sh
NETWORK_SEARCH=on NETWORK_SOURCE_URL=http://127.0.0.1:3001 node apps/registry/src/server.ts
```

Search `license`, open our license statement, then go back and open `fm.freemix.license.grant`. The samples hold only that search and that one Lexicon; anything else has no network results.

## Settings

All come from the environment. An empty value counts as unset. An invalid value stops the start with a message that names the setting.

| Setting | Default | Meaning |
| --- | --- | --- |
| `PORT` | `3000` | Port to listen on (`0`: any free one) |
| `HOST` | `127.0.0.1` | Address to listen on. The image sets `0.0.0.0` |
| `CONTENT_ROOT` | the repository root | Folder with `namespace.json`, `lexicons/`, `docs/`, `CHANGELOG.md` and the examples |
| `REPOSITORY_URL` | `https://github.com/Driftwell/lexicon-registry` | Used for links to files and for the package install command |
| `NETWORK_SEARCH` | `off` | `on` to search the network too. **Check Lexicon Garden's terms first** |
| `NETWORK_SOURCE_URL` | `https://lexicon.garden` | Where the network source is |
| `NETWORK_TIMEOUT_MS` | `3000` | Time limit of a request to the source, body included |
| `NETWORK_MAX_BYTES` | `262144` | Largest answer that is read from the source |
| `RATE_LIMIT_PER_MINUTE` | `60` | Requests one client may make in a minute, pages and stylesheet included |
| `TRUST_PROXY` | `off` | `on` to take the client address from the last `X-Forwarded-For` entry |

Behind a proxy, all clients share the proxy's address, and so one limit. Set `TRUST_PROXY=on` then, but only if the proxy sets that header.

## API

| Request | Answer |
| --- | --- |
| `GET /api/search?q=<text>` | `{query, results, network}`. `network` is `ok`, `off`, `unavailable` or `skipped` (one character) |
| `GET /xrpc/com.atproto.lexicon.resolveLexicon?nsid=<type name>` | `{uri, cid, schema}` |

Each result has `nsid`, `kind`, `description`, `origin` (`ours` or `network`), `publishedByAuthority` and `links` (`page`, which may be null, and `source`).

Errors are `{error, message}`: `InvalidRequest` (400), `NotFound` (404), `RateLimitExceeded` (429, with `Retry-After`) and `UpstreamFailure` (502).

**One difference from `com.atproto.lexicon.resolveLexicon`:** a type of ours that is not published has no record, so the answer holds `schema` without `uri` and `cid`, which the Lexicon of that method requires.

## The network source

Lexicon Garden, described in its [llms.txt](https://lexicon.garden/llms.txt). Search uses the `search_lexicons` tool of its MCP endpoint, the public way to search by description; it answers in Markdown. A lookup uses `resolveLexicon`. Each search makes two calls, with and without publishers that are not the DNS authority, to mark who publishes each result.

- Answers are cached in memory for 60 seconds (100 at most), and the server makes at most 60 calls a minute.
- If the source fails, is slow, or answers in an unknown form, our Lexicons are still found and the page says that network results are missing.
- A network schema nested more than 32 deep is not shown: its page and the lookup answer 502.
- The answer is prose that may change. Before turning network search on, run `node apps/registry/scripts/record-samples.mjs`, then the checks.

A publisher's summary is free text inside that answer and could imitate a result. The reader of the answer refuses any answer from the authority-only search in which a name occurs twice, which every such imitation causes. The wider search can still be made to list invented results, but they are marked as not published by the authority, and they cannot change what an authority's result says.

## Privacy

- No access log, no cookie, and no search text or client address written to disk or output.
- The rate limit keeps a salted hash of each client address in memory for one minute; the cache keeps searches and answers for one minute.
- With network search on, the search text is sent to Lexicon Garden, and the search page says so.
- Search text is in the address of a `GET` request. A proxy or host in front of the server may log it; turn that off there.

## Container

```sh
docker build -f apps/registry/Dockerfile -t lexicon-registry .
docker run --rm -p 3000:3000 lexicon-registry
```

`bash scripts/test-docker.sh` builds the image, starts it, searches it and removes both. It needs Docker, so `scripts/validate.sh` does not run it.
