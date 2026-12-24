# Entity Layer v0.1 spec, on AT Protocol

> Copy of the project spec, taken on 2026-12-24. Tasks that link to "the spec" mean this file. Do not change it: if the code needs something different, say so in the final reply of the session.

Entity Layer gives existing AT Protocol accounts private storage, item-by-item sharing, change requests, signed copies and swappable editors. AT Protocol handles identity, types and public content. The layer stores private data itself. The spec also defines shared public records for licenses, AI content tags and vouches, which any service can use. “Entity Layer” is a working name.

## What the layer adds

People keep the account and Personal Data Server (PDS) they already have. Public content stays there. The layer is an extra server that holds their private data and controls who can see or change it.

| Need | Handled by |
| --- | --- |
| Identity, login and recovery | AT Protocol: `did:plc` or `did:web` |
| Entity types | AT Protocol: Lexicons |
| Public data and its sync | AT Protocol: the PDS and public repositories |
| Permissions for public data | AT Protocol: OAuth permissions |
| Private data and moving it between hosts | **Entity Layer:** private storage, export and import |
| Permissions for private data | **Entity Layer:** grants, down to one item or field |
| Others asking to change your data | **Entity Layer:** change requests |
| Permanent copies that prove who sent them | **Entity Layer:** signed copies |
| Choosing your own editor | **Entity Layer:** editor registry and sandbox |
| Licensing content and crediting its author | Shared records: license statements and copy records |
| Saying whether AI made the content | Shared records: origin tags |
| Knowing whether a real person is behind an account | Shared records: vouches, managed by the vouch service |

The layer follows three rules:

1. **Public data lives in the PDS, private data in the layer.** Neither keeps the main copy of the other’s data.
2. **Only the layer saves changes to private data.** Services and other people ask.
3. **Both sides can be replaced.** Owners can move either host. Identity and public publishing sit behind internal boundaries, so AT Protocol itself could be replaced later.

MUST, SHOULD and MAY carry their RFC 2119 meanings. All `org.example.layer.*` names are placeholders until the project has a domain.

## Architecture

*Diagram: The layer keeps private data and the PDS keeps public data (Architecture · the layer beside an existing account)*

- **Layer server:** stores private items, checks grants and requests, signs delivered copies, runs editors in a sandbox.
- **Editor:** chosen by Ana, no network access. The layer sends it an item and receives a draft.
- **Ben or a service:** sees only the items Ana granted. Sends requests to the layer, and receives items and notices.
- **Ana's PDS:** public repository (posts, articles, profile) and identity (login, keys and recovery). The layer publishes to it.
- **Other AT Protocol apps:** read public data directly from the PDS, and ask the layer for private items.

Ben needs an AT Protocol account but not a layer server of his own. Private items can be reached only through the layer. For public records, apps connected straight to the PDS follow AT Protocol’s permissions instead.

## Where data lives

An entity is a record defined by a Lexicon, whether public or private. Where it is stored decides who can see it.

| Audience | Stored in | Who can read it |
| --- | --- | --- |
| Everyone | The owner’s public repository, on their PDS | Anyone; assume it is copied |
| Only the owner | The layer’s private storage | The owner |
| Chosen people or services | The layer’s private storage, plus a grant for each | Each grantee, through the layer |

A private item has a URI made of its owner’s DID, its type and a key:

```
entity://did:plc:ana/org.example.task/3lab2c
```

The URI names the owner, not the server, so it survives a move to another layer server.

**Private storage** keeps each item as a record encoded in DAG-CBOR, the same encoding AT Protocol uses. Each version is identified by its content hash, the CID. Files are stored separately by hash and follow the permissions of the items that use them. Deleting an item or replacing a version is final: the layer keeps no old content.

**Why not Spaces:** AT Protocol’s own private-data feature gives [all-or-nothing read access](https://github.com/bluesky-social/proposals/blob/main/0016-permissioned-data/README.md) to a space, and lets apps with permission write directly to the PDS. This design needs access per item and a single place that saves changes. Spaces is also a beta. The cost is that other AT Protocol apps can use private items only by supporting the layer’s API.

**Publishing** a private draft creates a new record in the public repository, with a new URI. The layer SHOULD keep a link from the draft to the published record. Deleting the public record does not remove copies held by others.

**Types** follow the [Lexicon rules](https://atproto.com/specs/lexicon): new versions may add optional fields, and breaking changes need a new name. Reuse a published Lexicon before creating one.

## Layer server

A layer server can be self-hosted or run by a provider, and can serve many accounts.

**Connecting an account**

1. The owner signs in to the layer with their AT Protocol handle, using OAuth.
2. The layer asks for [permission](https://atproto.com/specs/permission) to write its declaration and the public record types the owner chooses, and to send notices.
3. The layer creates the owner’s private storage and publishes a declaration in their public repository.

```json
{
  "$type": "org.example.layer.declaration",
  "service": "did:web:layer.example#entity_layer",
  "keys": [
    { "key": "did:key:zDn...", "validFrom": "2026-12-23T10:00:00Z" }
  ],
  "createdAt": "2026-12-23T10:00:00Z"
}
```

The record key is `self`. Because the owner’s account signs its public repository, the declaration proves which layer server and signing keys belong to that owner. Each account MUST have its own layer key.

**Finding someone’s layer:** resolve their handle to a DID, find their PDS, then read the declaration.

**Authenticating callers:** callers use AT Protocol [service authentication](https://atproto.com/specs/xrpc), a short-lived token signed by their account key. The layer MUST check the issuer, audience, method and expiry, and reject a reused `jti`. People can call through their own PDS with the `atproto-proxy` header. An app that calls for a person needs their OAuth permission to call any layer server, because each owner may use a different one. A service needs its own DID and signing key.

**Changing keys or provider:** add the new key, set `validUntil` on the old one, and update `service`. Old keys stay listed so earlier signed copies can still be checked.

**Connecting a service to private data**

1. The person signs in to the service with their AT Protocol account, so the service knows their DID.
2. The service sends them to their layer’s `/connect` page with a signed request. It names the service, the person’s DID, a return address, an expiry time, and each type or owner-only method it needs, with a reason.
3. The layer checks the signature, that the signed-in owner is the person named, and that the return address belongs to the service. It belongs only if it uses HTTPS and has the same host and port as an endpoint in the service’s DID document.
4. The owner approves, narrows or refuses each one. The page MUST warn that a service allowed to update or delete can destroy data for good, and that one allowed to share can send items without asking. The layer then creates the grants.
5. The layer returns the person to the service, which calls `listGrants` to see what it received.

Disconnecting a service removes all its grants.

**Moving and backing up private data**

- **Export** contains every private item, file, grant, service approval, waiting suggestion, received copy and history record, with their CIDs. It never contains signing keys. The owner downloads it by hand, and it is protected with a passphrase by default.
- **Import** checks each CID, creates a new layer key and updates the declaration. Item URIs and history stay the same, but web links to the old server stop working.
- **Planned move:** the new server first asks the old one to confirm that the move is still open and the export is current. Grants then stay active. The old server stops serving, and deletes the data after 30 days or when the owner asks.
- **No automatic backups:** if the server is lost, private data that is not in a saved export is lost too. The layer MUST say so before the owner connects. Automatic backups may come in a later version.
- **Lost provider:** the owner can sign in to a new layer with their AT Protocol account, import a saved export and replace the declaration. The old provider’s help is not needed. Grants and service approvals stay off until the owner confirms them, because some may have been removed after the export was saved.

## Grants

A grant gives one account or service access to specific items. The layer stores it with the private data and includes it in every export, so it survives a change of layer server.

```json
{
  "$type": "org.example.layer.grant",
  "audience": "did:plc:ben",
  "items": ["entity://did:plc:ana/org.example.task/3lab2c"],
  "access": "write",
  "operations": ["update"],
  "fields": ["/status"],
  "copy": "cached",
  "createdAt": "2026-12-23T10:05:00Z"
}
```

- **`audience`** is a single DID. Sharing with a team creates one grant per member.
- **`items`** lists item URIs. A grant MAY use `collections` instead, to cover every current and future private item of a type.
- **`access`** is `read`, `suggest` or `write`. Each level includes the ones before it. With `suggest`, changes wait for approval; with `write`, valid ones are accepted automatically.
- **`operations`** narrows `write` to any of `create`, `update`, `delete` and `share`. If it is missing, only `update` is allowed. `create` requires `collections`.
- **`fields`** limits which fields can change. If it is missing, all can.
- **`copy`** is `live`, `cached` or `delivered`.
- **`expiresAt`** is optional.

| Copy mode | Reader may keep | After the grant is removed |
| --- | --- | --- |
| `live` | Nothing beyond the current view | No longer available |
| `cached` | A temporary copy for outages | Erase on notice, or within 7 days without a successful check |
| `delivered` | A permanent signed copy | The copy remains valid |

The default is `cached`. These are terms, not technical guarantees, and the interface MUST say so when the owner removes a grant.

Public records need no grant to read. A `suggest` or `write` grant on one lets others propose changes, such as a correction to an article.

A grant MUST NOT cover the layer’s own record types, such as grants, history and received copies. Otherwise a service could give itself more access.

## Change requests

A change request names the version it is based on and carries a JSON Patch (RFC 6902). In AT Protocol, a record’s version is its content hash, the CID.

```json
{
  "requestId": "01JFTB3K5D",
  "item": "entity://did:plc:ana/org.example.task/3lab2c",
  "operation": "update",
  "baseCid": "bafyrei...",
  "patch": [
    { "op": "replace", "path": "/status", "value": "done" }
  ],
  "message": "Venue confirmed"
}
```

The layer handles it in this order:

1. Authenticate the caller. If this caller already used the `requestId`, return the original result, or an error if the content differs. A request refused at once does not use up its ID.
2. Find a grant that allows the operation and every field in the patch. Permissions from different grants are never combined.
3. Compare `baseCid` with the current record. If they differ, return `StaleBase` and the current CID.
4. Apply the patch and validate the result against its Lexicon.
5. With `write`, save it. With `suggest`, hold it for the owner, then repeat steps 2 to 4 before saving.

For `create`, the request carries `collection` and `record` in place of `item`, `baseCid` and `patch`.

For `share`, the request carries `item` and a proposed `grant`. This is how a mail service sends a message for its user. The proposed grant can give only `read` access, and only to an item covered by a write grant the service holds, whatever operations that grant lists. The owner confirms each one unless the service’s own grant lists `share`.

The layer MUST process requests for the same item one at a time. In public repositories it MUST also use the PDS’s `swapRecord` check, so an app writing directly at the same moment is not overwritten.

**History:** each accepted request is saved in private storage as an `org.example.layer.change` record, with the item, author, both CIDs and time. If the author has a layer key, they SHOULD sign a summary of the request: owner, request ID, operation, item and the CIDs before and after, where they apply. History MUST NOT keep the patch or other content. Without that signature, the history is only the owner’s word about who made the change.

## Signed copies and notices

A signed copy lets the recipient prove later what they received and from whom, even if the sender’s layer is gone.

```json
{
  "owner": "did:plc:ana",
  "recipient": "did:plc:ben",
  "uri": "entity://did:plc:ana/org.example.message/3lab7x",
  "cid": "bafyrei...",
  "record": { "$type": "org.example.message", "subject": "Venue", "text": "It is booked." },
  "deliveredAt": "2026-12-23T10:06:00Z",
  "sig": { "key": "did:key:zDn...", "value": "base64url..." }
}
```

The signature uses the owner’s layer key and covers everything except `sig`, encoded as DAG-CBOR. The recipient SHOULD store the owner’s declaration with the copy, including its repository proof, so it can be checked if the owner’s account disappears. The interface MUST tell the owner that `delivered` items are provable.

**Notices** tell a recipient that an item was shared, updated, deleted or no longer shared. A notice carries the event, URI and type, never the content.

- If the recipient has a layer, the notice goes there. Notices from strangers go to a separate requests list, unless the owner lets in people vouched for by someone they trust. A sender is known if the owner accepted them, or has sent or shared something with them.
- If not, the owner sends them a link. They sign in with their AT Protocol account to see the item.
- Senders retry for up to 3 days. Recipients can also call `listShared` to catch anything missed.

## Editors

An editor is a small web app that creates or changes records of certain types. Its publisher lists it as a public record, so anyone can build a registry by indexing these records.

```json
{
  "$type": "org.example.layer.editor",
  "name": "Quick Tasks",
  "version": "1.2.0",
  "collections": ["org.example.task"],
  "bundle": { "$type": "blob", "ref": { "$link": "bafkrei..." }, "mimeType": "application/zip", "size": 184320 },
  "createdAt": "2026-12-23T10:00:00Z"
}
```

The bundle is a blob, so its hash is built into the reference. The layer:

- MUST check that hash and serve the bundle from a separate origin, in an iframe sandboxed with `allow-scripts` only;
- MUST block network access with a Content Security Policy and stop the frame navigating elsewhere;
- MUST pass only the item being edited, never tokens or keys;
- MUST ask the owner before using a new version.

| Message | Direction | Carries |
| --- | --- | --- |
| `open` | Layer to editor | The record, or a type for a new one, and whether it is read-only |
| `draft` | Editor to layer | The full proposed record |
| `result` | Layer to editor | The new CID, or validation errors |
| `close` | Either way | Nothing |

Editors MUST preserve fields they do not recognize. Two editors are interchangeable only if they support the same body format, not just the same record type.

## Licenses and attribution

A license statement says how others may reuse one exact version of a public record. It is a separate public record, so it works with any type without changing that type’s Lexicon.

```json
{
  "$type": "org.example.license.statement",
  "subject": { "uri": "at://did:plc:ana/site.standard.document/3lab2c", "cid": "bafyrei..." },
  "license": "CC-BY-4.0",
  "attribution": "Ana Example",
  "createdAt": "2026-12-23T10:00:00Z"
}
```

The statement counts only if it is in the same account as the content. `license` uses an SPDX identifier. Each new version needs its own statement, which editors SHOULD add from the owner’s default.

A server that republishes the content MUST publish an `org.example.license.copy` record with the original URI and CID, the author’s DID, the license, and whether the content was changed.

**Rules for compatible apps**

- Show the author, a link to the original, the license and any changes. Look up the current handle from the DID.
- Compare CIDs. If they differ, present the copy as modified.
- Refuse to republish modified versions of content under a no-derivatives (ND) license.
- Require the same license on adaptations of share-alike (SA) content.
- Warn owners before publishing that people who already have the content under a Creative Commons license keep their rights, even if the original is deleted.

Licenses apply only to public content in this version. With no statement, apps MUST NOT assume that reuse is allowed. Preferences about AI training are separate, and SHOULD follow [Bluesky’s user intents proposal](https://ngerakines.leaflet.pub/3miowjw5c222y) once it settles.

These rules bind compatible apps only. Elsewhere, the records serve as evidence of the license and source.

## AI content tags

An origin tag states how a public record was made. It is the author’s claim, not proof.

```json
{
  "$type": "org.example.content.origin",
  "subject": { "uri": "at://did:plc:ana/site.standard.document/3lab2c", "cid": "bafyrei..." },
  "origin": "ai-assisted",
  "createdAt": "2026-12-23T10:00:00Z"
}
```

| Value | Meaning |
| --- | --- |
| `human` | The author states that no generative AI produced the content |
| `ai-assisted` | A person wrote it with help from generative AI |
| `ai-generated` | Generative AI produced most of it |
| No tag | Not stated; apps MUST NOT show it as human-made |

- An editor MUST tell the layer when its AI features were used, so that a tag is suggested. The author confirms it.
- An automated account SHOULD name the DID of the person or organization responsible for it.
- Apps MUST NOT tag someone’s content from an AI detector’s result alone.

## Vouches

A vouch is one person’s public statement that an account belongs to a real person they know. Vouches is a service of its own, but the records belong to the people involved, so any other service can use them.

```json
{
  "$type": "org.example.vouch.person",
  "subject": "did:plc:ben",
  "basis": "in-person",
  "createdAt": "2026-12-23T10:00:00Z",
  "expiresAt": "2027-12-23T10:00:00Z"
}
```

`basis` is `in-person`, `video-call` or `known-personally`. A vouch lasts at most one year. Renewing it needs a new acceptance.

**Making a vouch**

1. Ana proposes a vouch for Ben. The service keeps the proposal private.
2. Ben accepts or declines. He is told that an accepted vouch publicly links the two accounts.
3. If he accepts, the service writes the vouch to Ana’s repository and an `org.example.vouch.accept` record to Ben’s. The acceptance names the exact version of the vouch, by URI and CID, so any change to the vouch needs a new acceptance.
4. Either person can end it by deleting their record. Others may still hold old copies.

Services MUST ignore a vouch that is expired or has no matching acceptance.

**Using vouches in other services**

Trust depends on who is looking. A service checks whether the viewer vouched for the account, or whether someone the viewer vouched for did. This version looks no further than that second step. A viewer can ignore any voucher.

- Show who vouched, such as “Vouched for by Ana, whom you know”. Everyone can also see how many vouches an account has received, but names appear only for people the viewer knows, although the records themselves are public. Do not show a “verified human” badge.
- Missing vouches MUST NOT be presented as a sign of a bot, or be the only reason to block someone.
- The number counts only accepted, unexpired vouches, once per voucher. It is the same for every viewer, so it never reveals whom someone ignores. Accounts can raise it by vouching for each other, so services SHOULD explain that it proves nothing by itself.

Services can read the records directly, or call `org.example.vouch.getPaths` with a viewer and an account to get the matching vouches. Only the viewer, or an app acting for them, can call it, because the result could reveal whom they ignore. The number of vouches comes from `org.example.vouch.getCounts`, which anyone can call.

**When a vouch turns out to be wrong**

There are no automatic penalties, because false reports could be used to damage someone’s standing. Each person decides whom to stop trusting.

- A viewer can ignore a voucher at any time. That voucher’s vouches then stop counting for that viewer only. The public number does not change.
- The choice is private. The vouch service stores it at first and applies it to getPaths results. From stage 4 it moves to the viewer’s private storage in the layer, where other services can read it with a grant.
- Ignoring a voucher does not end the viewer’s own vouch for them. Knowing someone is real differs from trusting their judgment.
- When a voucher ends a vouch because the account was fake or sold, the service SHOULD prompt them to review their other vouches.

**What a vouch does not prove:** that the person has only one account, that the account was not sold later, or that its content was written without AI.

## API

The layer exposes ten XRPC methods. All require service authentication, and all names start with `org.example.layer.`.

| Method | Kind | Purpose |
| --- | --- | --- |
| `getItem` | Query | Read a granted item and its CID |
| `getSignedCopy` | Query | Get a signed copy; needs a `delivered` grant |
| `listShared` | Query | List items the caller has access to, with changes since a cursor |
| `requestChange` | Procedure | Submit a change request |
| `getRequest` | Query | Check a request the caller submitted |
| `notify` | Procedure | Deliver a notice to this account |
| `listGrants` | Query | List the caller’s own grants |
| `getFile` | Query | Read a file used by a granted item |
| `uploadFile` | Procedure | Upload a file to use in a change request |
| `confirmMove` | Procedure | Let the new server check a planned move with the old one |

Each call names the owner’s DID in an `owner` parameter, since one server can hold many accounts. For `notify`, `owner` is the recipient.

A caller can read a file only while the current version of an item they can read uses it. An upload is temporary until a saved change uses it. A change request MUST NOT refer to a file that the caller neither uploaded nor can read, or they could reach other files by guessing a hash.

| Error | Meaning |
| --- | --- |
| `ItemNotFound` | No such item, or no grant to read it |
| `ChangeNotAllowed` | Readable, but no grant allows this change |
| `StaleBase` | The item changed since `baseCid` |
| `InvalidRecord` | The result does not match its Lexicon |
| `AccountUnavailable` | The owner’s account is not on this server, its PDS cannot be reached for a public record, or access from an imported export still waits for the owner’s confirmation |
| `FileNotFound` | No such file, or the caller may not read or use it |

Managing grants, reviewing requests and choosing editors happen in the layer’s own interface and are not part of the public API.

Apps such as mail can also ask for owner-only methods, which work only on the inbox of the owner who approved them: received copies, the requests list and known senders. Reading, managing and deleting are approved separately.

## Limits and risks

- **Private data depends on the layer.** It holds the main copy, so losing it without a saved export loses the data. This version has no automatic backups and no undo.
- **There are two hosts to look after.** Moving everything means moving both the PDS account and the layer data.
- **Private data is invisible to other AT Protocol apps** unless they support the layer’s API.
- **Rules on public records can be bypassed.** An app with direct PDS permission follows that permission, not the layer’s grants.
- **The layer is a sensitive target.** It holds private data and access to every account it serves. Data, tokens and keys MUST be encrypted at rest, and permissions kept as narrow as possible.
- **Providers can read content.** This version has no end-to-end encryption. Self-hosting avoids relying on a provider.
- **Shared items need the layer online.** If it is down, grantees have only `cached` and `delivered` copies.
- **Copies cannot be recalled.** This applies to public records and to anything a grantee has seen.

The layer MUST keep a log of reads, changes, grants and notices that the owner can view. It MUST limit request size and rate, and refuse to fetch from private network addresses.

## Build plan

Each stage is useful alone and adds one risky part. Stages 1 to 3 use only public data, so they need no private storage.

### 1. Blog

Build the editor sandbox and publish articles as [standard.site](https://standard.site/) records in people’s existing accounts. The service also hosts the article pages and the links that verify them.

Standard.site leaves the body format to each platform. This stage fixes one format, Markdown, so that two editors can open the same article.

- [ ] A person signs in with an existing account and publishes an article.
- [ ] A second editor changes that article without losing data.
- [ ] Another standard.site reader shows the article.
- [ ] Disconnecting the service leaves the article records in the account.
- [ ] Each article carries a license statement and, if the author chose one, an origin tag.
- [ ] An article republished by a second server shows the author, source and license.

### 2. Short posts

Add an editor for Bluesky’s existing post type, `app.bsky.feed.post`. This gives a Twitter alternative its posts and audience without building a new network. A separate timeline is worth building only if it offers something Bluesky does not.

- [ ] A post written in the editor appears in Bluesky.
- [ ] One service publishes both an article and a post about it.

### 3. Vouches

Build the vouch service: propose, accept, renew and end vouches, and look up paths between two accounts. It is the first service whose data exists mainly for other services to use.

- [ ] Ana vouches for Ben, and nothing is public until he accepts.
- [ ] The blog shows Ana’s vouch to a signed-in reader who has vouched for Ana.
- [ ] A reader with no connection to Ana sees how many vouches Ben has received, but not Ana’s name.
- [ ] A group of fake accounts vouching for each other can raise its own number, but no other viewer sees a vouch from someone they know.

- [ ] A reader ignores Ana as a voucher, and her vouches stop counting for that reader but not for others.

### 4. Shared tasks

Add the layer server: private storage, connected services, grants, change requests, export and import.

- [ ] Ben sees one task of Ana’s and cannot find the others.
- [ ] Ben marks it done, but cannot change its title.
- [ ] Two changes from the same version give one save and one `StaleBase`.
- [ ] A task service connects and sees only the types Ana approved.
- [ ] Ana moves to another layer server and keeps her tasks, grants and history.
- [ ] Ana imports a saved export on a new server after the old one disappears, and nobody else has access until she confirms the list.
- [ ] A task service adds a file to a task, and only people who can read that task can open it.
- [ ] A service cannot get a grant on the layer’s own records.

### 5. Mail

Add signed copies, notices, the requests list and share requests, which the mail service uses to send. A message is a private record with one `delivered` grant per recipient. This works between AT Protocol accounts; ordinary email addresses would need a gateway.

- [ ] A message stays readable and verifiable after the sender’s layer is turned off.
- [ ] A message from a stranger lands in the requests list.
- [ ] A message from someone vouched for by a trusted contact reaches the inbox, if the owner allows it.
- [ ] A Bcc recipient is not visible to the others.

## Open questions

- **Background access:** how long can a layer server keep permission to publish before the owner must sign in again?
- **Markdown in standard.site:** is there a body format that existing readers already display?
- **Bundle size:** what blob size do common PDS hosts accept for editor bundles?
- **Groups:** should a team have its own identity, so that one grant follows its changing members?
- **Spaces later:** once Spaces is stable, should the layer offer to publish chosen items into a shared space for other apps?

- **Private vouches:** can someone prove they were vouched for without revealing by whom?
- **AI labels and the law:** which duties under [Article 50 of the EU AI Act](https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content) apply to these services?

## Sources

Read on December 23, 2026. The Spaces pages informed the decision not to use Spaces. The proposal was read from a copy dated October 17, before the public beta, so check it again before revisiting that decision.

- [Spaces guide](https://atproto.com/guides/spaces) and [spaces data guide](https://atproto.com/guides/spaces-data)
- [Spaces specification page](https://atproto.com/specs/space)
- [Proposal 0016, Atproto Spaces](https://github.com/bluesky-social/proposals/blob/main/0016-permissioned-data/README.md)
- [Permissions](https://atproto.com/specs/permission), [XRPC](https://atproto.com/specs/xrpc), [Lexicon](https://atproto.com/specs/lexicon) and [DID](https://atproto.com/specs/did) specifications
- [Spaces public beta announcement](https://atproto.com/blog/the-spaces-public-beta-is-now-live)
- [standard.site](https://standard.site/)

- [Review of vouching and other proof-of-personhood methods](https://arxiv.org/pdf/2008.05300)

This review, the user intents article and the EU page were read as search excerpts, not in full. The Creative Commons rules come from general knowledge and need a legal check.

The `swapRecord` check for public repositories and the `app.bsky.feed.post` type come from general knowledge of AT Protocol, not from these pages.
