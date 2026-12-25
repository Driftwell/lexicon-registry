# Service listing

How an operator lists a whole service (a blog, a vouch service, a mail service or a layer provider) in the services registry, what proof an app needs before it shows the listing, and the public queries of a registry. Names are given without the prefix of our namespace (see `namespace.json`). [The spec](spec.md) defines no record for this, so this is an addition. The record was decided on 2026-12-24. It and the queries can change until the types are published to the network.

A listing is **not a review**. It says only that the operator of a website offers this service.

## Service record: `registry.service`

A public record with a `tid` key, in the operator's own account. It is only the operator's claim: apps MUST check [one proof](#proof) before they show it.

| Field | Required | Content |
| --- | --- | --- |
| `app` | yes | `at://` address of a `community.lexicon.app.profile` or `community.lexicon.app.entry` record in the same account |
| `kind` | yes | `blog`, `vouch`, `mail` or `layer`. Readers MUST accept values that they do not know |
| `url` | yes | The website of the service, an `https:` URL |
| `service` | for `layer` only | The DID of the layer server, `#` and a service ID |
| `createdAt` | yes | When the record was made |

```json
{
  "$type": "org.example.registry.service",
  "app": "at://did:plc:abcdefghijklmnopqrstuvwx/community.lexicon.app.profile/self",
  "kind": "layer",
  "url": "https://layer.example/",
  "service": "did:web:layer.example#entity_layer",
  "createdAt": "2026-12-24T10:00:00Z"
}
```

### The app record

The name, description, links (such as the website, privacy policy and terms) and status of the service are in the app record, which uses the community Lexicons as they are. `app` has no CID, so the operator can edit that record without a new service record. It names the account by its DID, not by a handle.

A service of two kinds has two service records that point to the same app record. An operator with several services uses one `community.lexicon.app.entry` record for each.

### Rules that the schema cannot say

`checkServiceRecord` of the types package takes the record and the DID of the account that holds it. It answers `valid`, or the first rule that fails:

| Answer | Failed rule |
| --- | --- |
| `malformed` | The record does not match its schema, or the account is not a DID |
| `app-account` | `app` is not in the account that holds the record |
| `app-type` | `app` does not name a record of one of the two app types |
| `url` | `url` is not an absolute `https:` URL |
| `service` | `service` is missing for `layer`, present for another kind, or not valid |

A valid `service` has the same form as in the [layer declaration](layer-records.md#reading-a-declaration). The function does not fetch the app record and does not check any proof.

## Proof

Apps MUST check one of two proofs before they show a listing. `<host>` is the exact host name in `url`, without a port. A proof for a parent domain or a subdomain does not count.

1. **Handle:** the handle of the account is `<host>`, verified in both directions as in the [handle specification](https://atproto.com/specs/handle).
2. **File:** `https://<host>/.well-known/org.example.registry.service` (the file is named after the type of the record) contains the `at://` address of the service record, with the account's DID. The file has one address per line. A line must equal the address exactly, apart from white space around it.

For both proofs, `https://<host>/` must answer without redirecting to another host. The `.well-known` file, too, must not redirect to another host, because an open redirect on the website could then prove a listing.

The one who checks a proof fetches from addresses that anyone can put in a record, so they SHOULD refuse hosts that lead to private network addresses, and limit the size and time of each request.

### Layer services

For the kind `layer`, the `service` must also belong to the same operator:

- A `did:web` DID must use `<host>` or a subdomain of it.
- Any other DID must be the DID of the account that holds the record.
- The DID document must contain the service entry that `service` names.

A listing that fails one of these is not proven, even when its website is.

## Search services: `registry.searchServices`

A public query that needs no authentication.

| Parameter | Content |
| --- | --- |
| `q` | Text, at most 256 bytes. How it matches is the registry's choice |
| `kind` | Only services of this kind |
| `limit` | 1 to 100, default 25 |
| `cursor` | From the previous page |

The output is `services` and, when there are more, `cursor`. Every result is a [service result](registry-queries.md#service-result-registrydefs) with the status `active`. The listings that the registry saw first most recently come first, with or without filters.

## Get services: `registry.getServices`

A public query that needs no authentication. `uris` takes 1 to 50 addresses of service records. The output `services` has one [service result](registry-queries.md#service-result-registrydefs) for each, in the same order, including those that the registry has not found.

## Rules for callers

- A listing is **not a review**, and apps SHOULD say so.
- A record that an app reads itself is only a claim. Check it with `checkServiceRecord`, and check one [proof](#proof), before showing it.
- Check each result of a registry with its validator and with `isServiceResultConsistent`. `proof` and `checkedAt` say what the registry found and when.
- The content of the app record is the operator's text. Link only to its `https:` links.
- `accountIndicators` of an app record says nothing that a listing may pass on: a registry removes it, and no app should present it as a sign of who uses a service. Listings have no ratings or user counts.
