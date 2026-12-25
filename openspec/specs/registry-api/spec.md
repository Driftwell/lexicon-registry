# registry-api Specification

## Purpose

Gives programs the same search and Lexicon lookup as the site, as JSON.

## Requirements

### Requirement: Search endpoint
`GET /api/search?q=<text>` SHALL return the query, the results in the site's order (type name, kind, description, origin, whether published by the DNS authority, links) and the state of network search: `ok`, `off`, `unavailable` or `skipped`. A missing or too long `q` SHALL give status 400.

#### Scenario: Search without the network
- **WHEN** `q` is "license" and the network source is off, failing or silent
- **THEN** the response has status 200, our matches first, and the network state `off` or `unavailable`

#### Scenario: Missing query
- **WHEN** `q` is missing
- **THEN** the response is status 400 with `error` and `message`

### Requirement: One Lexicon by type name
`GET /xrpc/com.atproto.lexicon.resolveLexicon?nsid=<type name>` SHALL answer in that method's shape: `uri`, `cid` and `schema`. For a type of ours that is not published, `uri` and `cid` SHALL be left out and `schema` returned. Ours SHALL be answered from our own data.

#### Scenario: Published Lexicon
- **WHEN** the type is published, ours or from the network
- **THEN** the response holds `uri`, `cid` and `schema`

#### Scenario: Unpublished type of ours
- **WHEN** the type is ours and not published
- **THEN** the response holds `schema` and no `uri` or `cid`

### Requirement: Lookup errors
The lookup SHALL answer errors as `{error, message}`: `InvalidRequest` (400) for a missing or invalid type name, `NotFound` (404) for an unknown one, including any that is not ours while network search is off, and `UpstreamFailure` (502) when the network source cannot answer.

#### Scenario: Network off
- **WHEN** network search is off and the type is not ours
- **THEN** the response is 404 `NotFound` and no request leaves the server

#### Scenario: Source failing
- **WHEN** network search is on, the type is not ours and the source fails
- **THEN** the response is 502 `UpstreamFailure`
