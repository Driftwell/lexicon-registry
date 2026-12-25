# Design

## Context

The task fixes the fields, limits, algorithms and checks. The package already has `readDeclaration`, `PROTECTED_TYPES`/`isProtectedType` (`src/layer-records.ts`), `isHttpsUrl` (`src/https.ts`), and signs and verifies with `@atproto/crypto` (`src/address-proof.ts`). This design settles only what the task leaves open. All of it can change until DW-LEX-0020.

## Goals / Non-Goals

**Goals:** a format strict enough that two implementations accept the same requests; checks that are pure functions.

**Non-Goals:** resolving DIDs, storing used IDs, the page, creating grants, the shape of `listGrants`.

## Decisions

### Token

- Header: exactly `typ` and `alg`. Payload: the claims of the task, with `iat` and `exp` as whole seconds. Unknown top-level claims are ignored, as usual for JWTs; unknown fields in `types` and `methods` entries refuse the request.
- Signature: 64-byte compact, low S, base64url without padding (what `@atproto/crypto` makes and verifies). Every part must be canonical base64url.
- Key: the `verificationMethod` `#atproto` (or `<iss>#atproto`) of the issuer's DID document, of type `Multikey`, as for service authentication. `alg` must match its curve. The document's `id` must equal `iss`. Other keys or legacy key types are not accepted.
- `aud` is one string, `<layer DID>#<service ID>`, compared exactly with the layer's own value.
- `iat` may be up to 60 s ahead of the layer's clock. `exp` gets no leeway. `exp - iat` is 1 to 600 s. The maker uses 300 s unless told otherwise.
- `jti` 1–128 characters; `state` 1–512; `reason` 1–300 (both required, counted in Unicode code points).

### Entries of `types` and `methods`

- `types[]`: `{ "type", "access", "operations", "copy", "reason" }`. `access` is `read`, `suggest` or `write`; `operations` is absent for `read` and required, non-empty and without repeats otherwise; `copy` is `live`, `cached` or `delivered`, and required. Unknown values refuse the request.
- "Separate, clearly marked requests": `share` and `delete` each have their own entry, whose `operations` holds only that word, with its own reason. A `share` entry needs `write` (without confirmation is an automatic action); a `delete` entry needs `suggest` or `write`. A type appears at most once per kind (ordinary, `delete`, `share`). The layer makes one grant per approved entry, which works because an operation is always found in one grant. Alternative: flags on one entry, rejected because one reason would cover everything.
- The limit of 20 counts entries of `types`.
- `methods[]`: `{ "name", "reason" }`, names not repeated. At least one entry in `types` or `methods`.
- An unknown permission name does not refuse the whole request: the check returns it apart from the known ones, so the layer shows it as refused and cannot approve it. This follows "A layer that does not know a permission refuses it and shows this".
- The request carries no service name. A layer shows the service by its DID (and handle, if it has one).

### Checks and reasons

`checkConnectRequest({ token, didDocument, audience, owner, now, remember })`. The first failure wins, in this order: `too-long`, `malformed`, `type`, `algorithm`, `issuer`, `signature`, `audience`, `return-address`, `claims` / `unknown-field` / `layer-type`, `lifetime` / `not-yet-valid` / `expired`, `other-person`, `replayed`.

- `readConnectIssuer(token)` gives the unverified `iss`, so the caller can fetch the DID document first.
- `remember(iss, jti, expiresAt)` returns `true` only if the pair is new. It is called last, only for a request that passed everything else, so a refused request does not use up its ID. The layer must keep the pair until `expiresAt`, and keep the checked result for the page rather than check the token again.
- `return-address`: `returnUri` must be an `https:` URL written in full, without user, password or fragment, and without the query names `state`, `iss` or `result`. Its host and effective port must equal those of an endpoint URL (string `serviceEndpoint`) in the DID document, as parsed by the WHATWG URL parser. No suffix or subdomain match.
- A failure carries `returnTo` (`returnUri`, `state`) only when signature, audience and return address passed and `state` is valid. Only then may the layer offer to return `refused`, after showing the error. So no redirect goes to an unproven address. Alternative: never redirect on failure, rejected because the service would get no answer for an expired request.

### Finding the page

`findConnectPage({ declaration, didDocument })` uses `readDeclaration` and gives `page` (URL and `aud`), `no-layer` or `invalid`. The caller reads the declaration, then resolves the DID that `readDeclaration` names. The endpoint is the DID document's `service` entry with that ID, and must be `https:` without user, query or fragment; one trailing slash is dropped before `/connect`.

### Response

`state`, `iss` (the layer DID) and `result` are added to the query of `returnUri`. `readConnectResponse` needs the expected `state` and layer DID and refuses other values or repeated names. `result` is only a hint: the service learns what it got from `listGrants`.

### API tokens

A connect request has no `lxm`, and `docs/connect.md` states that a layer's API MUST refuse `typ` `connect-request+jwt` and a token without `lxm`. The connect check refuses every other `typ`.

### Vectors

`scripts/vectors/connect.mjs` signs with `@atproto/crypto` directly, not with the package, using keys derived from public phrases, so the output is deterministic. Each case holds the token, the check inputs and the expected result.

## Risks / Trade-offs

- A JWT in the address bar can be logged → short life, one use, bound to one layer and person, and it grants nothing without the owner.
- Anyone can make a `did:web` service and ask for access → the page shows who asks; the owner decides.
- `#atproto`-only keys may exclude a service with another key id → matches service authentication; can be widened later.
- After an import, the spec names `AccountUnavailable` for access that waits for the owner, and the task says `listGrants` shows nothing. The document says `listGrants` shows nothing; other methods are DW-LEX-0012's.
