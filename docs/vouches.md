# Vouches

A vouch is one account's public statement that another account belongs to a real person its author knows. The records belong to the people involved, so any service can read them. A vouch service also answers two queries about them. Names are given without the prefix of our namespace (see `namespace.json`). The background is in [the spec](spec.md#vouches).

In this document, the **voucher** is the account that vouches and the **subject** is the account vouched for.

## Vouch record: `vouch.person`

A public record in the voucher's account, with a `tid` key.

| Field | Required | Content |
| --- | --- | --- |
| `subject` | yes | DID of the account vouched for |
| `basis` | yes | How the voucher knows that the person is real: `in-person`, `video-call` or `known-personally`. Other values may be added |
| `createdAt` | yes | When the vouch was made |
| `expiresAt` | yes | When it ends, at most one year after `createdAt` |

A record alone proves nothing: see [which vouches count](#which-vouches-count).

## Acceptance: `vouch.accept`

A public record in the subject's account, with a `tid` key.

| Field | Required | Content |
| --- | --- | --- |
| `vouch` | yes | `uri` and `cid` of the `vouch.person` record (`com.atproto.repo.strongRef`) |
| `createdAt` | yes | When it was accepted |

An acceptance names one version of a vouch. A vouch that was edited has another CID, so it stops counting until it is accepted again. A renewal is a new vouch with a new acceptance. An accepted vouch publicly links the two accounts. Either person ends it by deleting their record, although others may still hold old copies.

## Which vouches count

A vouch is valid at a given time only if all of these hold. Services MUST ignore any other.

1. It is not about its own author: `subject` is not the account that holds the record.
2. It lasts at most one year: `expiresAt` is not after the same date and time, in UTC, in the year after `createdAt`. For 29 February, that is 28 February.
3. It is not dated ahead: `createdAt` is at most 5 minutes after the given time. Without this, a date in the future would stretch a vouch beyond a year.
4. It has not expired: the given time is before `expiresAt`.
5. The subject's account holds a `vouch.accept` record that names both the URI and the CID of this version of the vouch. An acceptance in any other account does not count.

Times are compared to the millisecond.

### Reading the records directly

1. To find the vouches that an account has received, list the `vouch.accept` records in that account, and read the vouch that each one names from the voucher's account. A vouch without an acceptance does not count, so there are no others to find.
2. Validate both records against their schemas, and compute the CID of the vouch as read ([record CIDs](entity-uri.md)). The schema alone does not make a vouch count.
3. Apply the rules above. Read the records again when it matters: either one may since have been edited or deleted.
4. Count each voucher once, however many valid vouches it has for the account.

The types package has `checkVouch`, which applies the rules and names the first reason why a vouch fails: `malformed`, `self-vouch`, `too-long`, `not-yet-valid`, `expired` or `not-accepted`. `malformed` means that the address is not that of a `vouch.person` record of a DID, or that a field it reads is missing or no datetime. `vouchExpiryLimit` gives the latest allowed `expiresAt`. Neither validates a record or computes a CID. Cases for other implementations are in [`vectors/vouch/`](../packages/lexicons/vectors/vouch/cases.json).

### Checking a path

A path from a viewer to an account is one vouch (the viewer vouched for the account) or two (someone the viewer vouched for did). Look no further. To check a path that a service returned, read both records of every step from their accounts and check that:

- each record still has the CID given, and each vouch is valid;
- the first vouch is in the viewer's account;
- with two steps, the second vouch is in the account that is the subject of the first;
- the subject of the last vouch is the account asked about.

### What apps show

- Show who vouched, such as "Vouched for by Ana, whom you know". Show names only for people the viewer knows. Do not show a "verified human" badge.
- Missing vouches MUST NOT be presented as a sign of a bot, or be the only reason to block someone.
- A vouch does not prove that the person has only one account, that the account was not sold later, or that its content was written without AI.

## Ignored vouchers: `vouch.ignore`

A viewer can ignore any voucher. That voucher's vouches then stop counting for that viewer only, and the public counts do not change.

| Field | Required | Content |
| --- | --- | --- |
| `subject` | yes | DID of the ignored voucher |
| `createdAt` | yes | When it was ignored |

This is a **private item**. Its address starts with `entity://` ([addresses of private items](entity-uri.md)), not `at://`, and it MUST NOT be written to a public repository. Readers treat two entries for one person as one. The vouch service stores the choice at first; from stage 4 it is in the viewer's private storage in the layer, where other services can read it with a grant.

Ignoring a voucher does not end the viewer's own vouch for them: knowing that someone is real differs from trusting their judgment.

## Paths: `vouch.getPaths`

Which valid vouches connect a viewer to an account?

| Parameter | Content |
| --- | --- |
| `viewer` | DID of the account that looks |
| `account` | DID of the account that is looked at |
| `limit` | 1 to 100, default 50 |
| `cursor` | From the previous page |

The output is `paths` and, when there are more, `cursor`. Each path has `steps`, one or two, in order from the viewer. Each step has `vouch` and `acceptance`, the URI and CID of both records, so that the caller can [check them](#checking-a-path). The voucher is the account in `vouch.uri`.

A service SHOULD return one path for each chain of accounts, with the vouches that expire last, and SHOULD list one-step paths first. No paths is a normal empty result.

There is no score, no verification mark, no path from a starting point chosen by the service, and no sign that anything was left out. Paths through a voucher the viewer ignores are omitted, while the viewer's own vouch for that account stays.

### Who may ask

The answer could reveal whom the viewer ignores, so the query needs service authentication, and the token's issuer MUST equal `viewer`: only the viewer, or an app acting for them, can ask. Every other caller gets the same error, `Forbidden` (HTTP status 403). So does a request with no token, an invalid or expired one, or one made for another service or method. The service checks this before anything else about the data, so such a caller gets `Forbidden` also while the index is not ready.

## Counts: `vouch.getCounts`

How many vouches has each account received? The query is public and needs no authentication.

| Parameter | Content |
| --- | --- |
| `accounts` | 1 to 50 DIDs |

The output `counts` has one `{account, count}` for each account asked for, in the order asked. There is no viewer and there are no names.

The number counts valid vouches, once per voucher. It is the same for everyone and MUST NOT depend on anyone's ignore list, so it never reveals whom someone ignores. It does **not** prove that the account is a real person, because accounts can vouch for each other, and apps SHOULD say so.

## While the index is not ready: `TemporarilyUnavailable`

A service builds an index of the records to answer both queries. While it is being built or rebuilt, for example after a lost database, both answer with the error `TemporarilyUnavailable`: HTTP status 503, with a `Retry-After` header when the service can estimate the time.

- The whole call fails. A service MUST NOT return zero, an empty result or a partial number while its index is incomplete.
- Apps MUST NOT show this as zero or "no vouches". They show nothing, or that vouches cannot be loaded now.
- Treat any other failed call the same way. An error from a proxy may have another name.
