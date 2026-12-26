# Connect requests

How a service asks the owner of a layer server for access to private data: it sends the person to their layer's `/connect` page with a signed request. Any service MUST work with any layer server, so both follow these rules. Names of our types are given without the prefix of our namespace (see `namespace.json`). The background is in [the spec](spec.md#layer-server). These rules were chosen on 2026-12-24 and can change until the stage 4 types are published to the network.

The types package has a function for each step. None of them uses the network or stores anything: you pass in DID documents and, for one-time use, your own store.

| Who | Function |
| --- | --- |
| Service | `findConnectPage`, `createConnectRequest`, `connectUrl`, `readConnectResponse` |
| Layer | `readConnectIssuer`, `checkConnectRequest`, `buildConnectResponse` |

## Resolving DIDs

Both sides resolve a DID that someone else named. A layer does so for the issuer of a request that it has not checked yet. Resolve with a client that uses HTTPS, refuses private, loopback and link-local addresses (also after DNS resolution and after a redirect), and limits the time and size of the answer.

## Finding the page

1. Read the person's [declaration](layer-records.md#layer-declaration-layerdeclaration).
2. Resolve the DID that its `service` names (`readDeclaration`).
3. Take the `service` entry of that DID document with the same service ID. Its endpoint MUST be an `https:` URL without user, query or fragment.
4. Drop one trailing slash and add `/connect`.

`findConnectPage` gives the page (its `url`, the `audience` of the request and the `did` of the layer), `no-layer` or `invalid`.

If there is no declaration, or it has no `service`, the person has **no layer now**: make no request, and tell them that they need a layer first. For an invalid declaration or DID document, make no request either. Never use an address that you remember from before.

## Request

The request is a compact JWT in the query parameter `request`:

```text
https://layer.example/connect?request=<header>.<claims>.<signature>
```

The whole token is at most 8,000 characters. Every part is base64url without padding, written the one canonical way.

### Header

Exactly these two fields:

| Field | Content |
| --- | --- |
| `typ` | `connect-request+jwt` |
| `alg` | `ES256K` or `ES256` |

### Signature

The signature is over `<header>.<claims>`, as in [AT Protocol service authentication](https://atproto.com/specs/xrpc): ECDSA with SHA-256, compact (64 bytes), with a low S. The key is the entry `#atproto` (or `<iss>#atproto`) of `verificationMethod` in the service's DID document, of type `Multikey`. The `id` of the document MUST be `iss`, and `alg` MUST match the curve of the key. No other key or key type is accepted.

### Claims

```json
{
  "iss": "did:web:tasks.example",
  "aud": "did:web:layer.example#entity_layer",
  "sub": "did:plc:ana",
  "iat": 1798192800,
  "exp": 1798193100,
  "jti": "01JFTB3K5D",
  "returnUri": "https://tasks.example/connected",
  "state": "b3BhcXVl",
  "types": [
    { "type": "org.example.task", "access": "read", "copy": "cached", "reason": "To show your tasks" }
  ],
  "methods": [{ "name": "inboxRead", "reason": "To show your mail" }]
}
```

| Claim | Content |
| --- | --- |
| `iss` | The DID of the service, a `did:plc` or `did:web` in [normal form](entity-uri.md#address-of-a-private-item) |
| `aud` | The layer server's DID, `#` and service ID: one string, exactly as in the declaration |
| `sub` | The DID of the person |
| `iat`, `exp` | Times in whole seconds since 1970. `exp` is 1 to 600 seconds after `iat`; `createConnectRequest` uses 300 |
| `jti` | A one-time ID of 1 to 128 characters |
| `returnUri` | Where the layer returns the person |
| `state` | 1 to 512 characters that the service checks on return. Make it unguessable and tie it to the person's session |
| `types` | The access to types that is asked for, at most 20 entries |
| `methods` | The owner-only permissions that are asked for |

All are required. `types` or `methods` may be empty, but not both. Lengths are counted in Unicode code points. A layer ignores other claims. The request carries no name of the service: the page shows the service by its DID, and by its handle if it has one.

### Entries of `types`

| Field | Required | Content |
| --- | --- | --- |
| `type` | yes | The NSID of a record type |
| `access` | yes | `read`, `suggest` or `write`, as in a [grant](layer-records.md#grant-layergrant) |
| `operations` | unless `read` | `create`, `update`, `delete`, `share`: at least one, without repeats. Absent for `read` |
| `copy` | yes | `live`, `cached` or `delivered`: what the service may keep |
| `reason` | yes | 1 to 300 characters: why the service needs it |

- A request is for a **whole type**, never for single items, so `create` is possible.
- **`delete` and `share` are separate requests.** Each is alone in the `operations` of its own entry, with its own reason. A `delete` entry has access `suggest` or `write`; a `share` entry has access `write`, because it lets the service send private items to others without asking.
- A type appears at most once in each of the three kinds of entry: `delete`, `share` and the rest.
- The limit of 20 counts entries, not types.
- A [protected type](layer-records.md#protected-types), in any case of its letters, MUST NOT be asked for: a service could give itself access. Every other type may be.
- An entry with any other field or value refuses the whole request, because it could widen access.

### Entries of `methods`

Each entry has `name` and `reason` (1 to 300 characters), and no other field. A name appears at most once. The owner-only permissions, listed in `OWNER_PERMISSIONS`, are:

| Name | For |
| --- | --- |
| `inboxRead` | Reading the inbox |
| `inboxManage` | Managing the inbox |
| `inboxDelete` | Deleting from the inbox, which is final |

The methods that each one opens are [inbox methods](inbox.md#who-may-call):

| Name | Methods |
| --- | --- |
| `inboxRead` | `layer.listNotices`, `layer.listReceivedCopies`, `layer.getReceivedCopy`, `layer.listSenders`, `layer.getSenderRule` |
| `inboxManage` | `layer.setSender`, `layer.setSenderRule` |
| `inboxDelete` | `layer.deleteReceivedCopy` |

A permission says nothing about record types. Notices and copies are limited to the [types that the owner approved](inbox.md#approved-record-types) for the service, so a mail app also asks in `types` for access to messages.

The owner approves or refuses **each one**, and `inboxDelete` is always a separate choice. A layer that does not know a name refuses that permission and shows this; it MUST NOT treat it as another one. The rest of the request can still be approved. `checkConnectRequest` gives such entries apart, in `unknownMethods`. `createConnectRequest` makes no request with one.

## Checks of the layer

The layer has the owner sign in first. Then:

1. `readConnectIssuer` gives the `iss` of the token, **unchecked**.
2. Resolve that DID.
3. `checkConnectRequest` with the token, the DID document, the layer's own `audience`, the signed-in `owner`, the time `now` and `remember`.

The first failure wins, in the order of this table.

| Reason | The request |
| --- | --- |
| `too-long` | Has more than 8,000 characters |
| `malformed` | Is not three canonical base64url parts with a JSON object as header and claims, or the header has another field than `typ` and `alg` |
| `type` | Has another `typ`, such as an API token |
| `algorithm` | Has another `alg` |
| `issuer` | Has an `iss` that is not a DID in normal form, or the document is not that DID's or has no usable key |
| `signature` | Is not signed by that key |
| `audience` | Is for another layer or service ID |
| `return-address` | Has a `returnUri` that does not [belong to the service](#return-address) |
| `claims` | Lacks a claim, breaks a limit or an entry rule, asks for nothing, or has a time that is not a whole number |
| `unknown-field` | Has an unknown field in an entry |
| `layer-type` | Asks for a protected type |
| `lifetime` | Is valid for less than 1 or more than 600 seconds |
| `not-yet-valid` | Has an `iat` more than 60 seconds ahead of `now` |
| `expired` | Has an `exp` of `now` or earlier; there is no leeway |
| `other-person` | Has a `sub` other than the signed-in owner |
| `replayed` | Has a pair of `iss` and `jti` that was used before |

`remember(iss, jti, expiresAt)` MUST store the pair and answer `true` only if it was not stored yet, in one step. Keep it until `expiresAt`. It is called last, so a refused request does not use up its ID. Check a request once and keep the result for the page: a second check of an accepted request answers `replayed`.

### Return address

`returnUri` belongs to the service only if all of this holds:

- It is an `https:` URL written in full, without user, password or fragment, and without a backslash, space or control character.
- Its query has no parameter `state`, `iss` or `result`.
- Its host and port are those of an endpoint in the service's DID document (a `serviceEndpoint` that is a URL). They are compared exactly, as the WHATWG URL parser reads them, with the default port for one that is not written. A subdomain, a longer host name or another port is another address.

### When a check fails

The layer shows the error. **It MUST NOT redirect when the reason is `signature`, `audience`, `return-address` or one above them in the table**: the address is not proven to be the service's. For a later reason the result has `returnTo` (`returnUri` and `state`), if `state` is valid, and the layer may then offer to return `refused`. Without `returnTo`, it never redirects.

## The page

- Names, reasons and everything else that the service sends are **untrusted text**. Show them as plain text, never as markup or links, and keep them apart from the layer's own words.
- The owner approves, narrows or refuses each entry and permission. Mark `delete` and `share` clearly. The page MUST warn that a service allowed to update or delete can destroy data for good, and that one allowed to share can send items without asking.
- A request grants nothing by itself. Protect the owner's decision against forged form posts.
- For each approved entry, the layer makes one [grant](layer-records.md#grant-layergrant) with the `audience` `iss`, the `collections` of that one type, and the entry's `access`, `operations` and `copy`.

## API tokens

A connect request is never an API token, nor the reverse. A layer's API MUST refuse a token with `typ` `connect-request+jwt`, and a token without `lxm`. A connect request has no `lxm`. The connect check refuses every other `typ`.

## Response

The layer returns the person to `returnUri`, keeping its query and adding:

| Parameter | Content |
| --- | --- |
| `state` | The `state` of the request |
| `iss` | The DID of the layer server, without the service ID |
| `result` | `approved` (all or part) or `refused` |

The address carries **no** grants, tokens or item addresses. `buildConnectResponse` makes it.

The service accepts the visit only if `state` is that of the person's session and `iss` is the layer it sent them to, each parameter once (`readConnectResponse`). Anyone can make such an address, so `result` is only a hint: the service calls `listGrants`, which shows its grants and its owner-only permissions, to see what it received.

## Asking again

- **One more type or permission:** send a new request that names only that. A request replaces nothing by itself, so earlier access stays.
- **After being disconnected:** disconnecting a service removes all its grants and permissions. The service has nothing in `listGrants`, and may send a new request.
- **After an import:** access from a saved export waits until the owner confirms it. The service sees nothing in `listGrants`, and may send a new request.

## Test vectors

In the types package, `vectors/connect/cases.json` holds `cases`: a valid request with each algorithm, and at least one for each reason. Each has a `name`, the `token`, the inputs `didDocument`, `audience`, `owner` and `now`, the pairs `usedIds` that were used before, and the `expected` result, with times as ISO 8601 text. The keys are made from public phrases: never accept them.
