# Design

## Context

See the proposal for the motivation. The task sets the verdict rule and lists first candidates. The planned types come from `docs/spec.md` and from the descriptions of the later DW-LEX tasks, which add types and fields that the spec does not have.

Checked on 2026-12-24, without an account:

- `GET https://lexicon.garden/xrpc/com.atproto.lexicon.resolveLexicon?nsid=<name>` returns `uri`, `cid` and the full `schema`.
- `POST https://lexicon.garden/mcp`, tool `search_lexicons` with `mode: "semantic"`, returns candidates. By default it lists only names published by their DNS authority.

## Goals / Non-Goals

**Goals:** a verdict for every planned type that a reader can check against an exact schema version.

**Non-Goals:** writing or installing any Lexicon, changing names from the spec, modelling AI training preferences, and scripts or tests that stay in the repository.

## Decisions

**One row per type name (NSID), 50 in all.** This includes queries, procedures, shared objects and private records, not only public records. The inventory, by group:

| Group (task) | Names under `org.example.` |
| --- | --- |
| stage-1 (0005) | `license.statement`, `license.copy`, `content.origin`, `layer.editor`, `content.images`, `content.addressProof` |
| vouch (0010) | `vouch.person`, `vouch.accept`, `vouch.ignore`, `vouch.getPaths`, `vouch.getCounts` |
| registry (0015, 0017) | `registry.service`, `registry.searchEditors`, `registry.getEditors`, `registry.listEditorVersions`, `registry.searchServices`, `registry.getServices` |
| stage-4 (0011, 0012, 0018, 0021, 0022) | `layer.declaration`, `layer.grant`, `layer.change`, `layer.suggestion`, `layer.publication`, `layer.defs`, `task`, `layer.getItem`, `layer.listShared`, `layer.requestChange`, `layer.getRequest`, `layer.listGrants`, `layer.confirmMove`, `layer.getFile`, `layer.uploadFile` |
| stage-5 (0013, 0016) | `layer.getSignedCopy`, `layer.notify`, `message`, `mail.sent`, `mail.state`, `layer.receivedCopy`, `layer.deletedMarker`, `layer.notice`, `layer.senderDecision`, `layer.senderRule`, `layer.listNotices`, `layer.listReceivedCopies`, `layer.getReceivedCopy`, `layer.listSenders`, `layer.getSenderRule`, `layer.setSender`, `layer.setSenderRule`, `layer.deleteReceivedCopy` |

A row per family would be shorter, but the task asks for a row per Lexicon. Rows may share a candidate.

**Judge against the full need.** "What ours needs" is the spec plus the fields and rules in the task that defines the type, read from the tasks app at apply time. A candidate goes to "For David to confirm" only if it covers all of that with the same meaning. A partial match is `define our own`, and the reason names what is missing. A published part that fits inside our type is named in the reason.

**Read schemas, not summaries.** Every candidate named in a row is resolved, including definitions it refers to when they decide the verdict. The candidates in the task table, the two vouch records and `app.certified.badge.response` are all resolved. The vouch verdicts are already decided and are recorded as such.

**Search by meaning and by name.** At least one semantic search for each type or close family of types. A row with no candidate says which searches found none, so "nothing found" differs from "not searched".

**Cite versions.** Each candidate cell gives the NSID linked to `https://lexicon.garden/lexicon/<did>/<nsid>`, the `at://` URI and the CID that `resolveLexicon` returned. The document states the date read.

**Referenced types are listed apart** from the planned ones: `com.atproto.repo.strongRef`, `community.lexicon.app.profile`, `community.lexicon.app.entry`, `site.standard.document`, `site.standard.publication`, `at.markpub.markdown` and `app.bsky.feed.post`, each with URI and CID. `community.lexicon.preference.ai` is noted as left out of this version.

**Failures keep the default.** If a schema or search cannot be read, the row says so and stays `define our own`, with no invented URI or CID.

**Public repository.** The document holds only facts about published schemas and our contracts. It has no account data beyond the publisher DIDs in the schema URIs, and no notes about other projects' work.

## Risks / Trade-offs

- Third-party schema text is untrusted input → use it only as data, and describe it in our own words.
- Search can miss a type → the document says it is a review of what was found on that date.
- Candidates can change later → the CID shows which version was judged.
- The list of names comes from tasks that may change → later tasks add a row when they add a type.
