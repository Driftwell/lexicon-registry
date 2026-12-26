# Planned moves

How the new layer server of a planned move asks the old one whether the move is still open and the imported export is current: the call `layer.confirmMove`, and what both servers do around it. Names are given without the prefix of our namespace (see `namespace.json`). The background is in [the spec](spec.md#api). The fields, the hold and the cancel rule were chosen on 2026-12-24 and can change until the types are published to the network.

In a planned move, access rights stay active on the new server. In a recovery from a saved export, they stay off until the owner confirms them. A file cannot prove which case it is: an old file from a cancelled move could bring back removed grants. So the new server asks the old one.

The types package has a function for each rule that code can check. None of them uses the network, and none stores anything.

| Who | Does |
| --- | --- |
| Old server | Serves `confirmMove`, stops accepting changes once it has confirmed, and cancels |
| New server | Imports the export, asks, and writes the declaration |
| The owner's PDS | Gives the token, and holds the [declaration](layer-records.md#layer-declaration-layerdeclaration) |

## What the export must carry

The format of an export is defined elsewhere. It has the [files](files.md#removal) of current items and waiting suggestions, and no held uploads. A planned move needs three things from it:

- the **move ID** (`moveId`): at least 128 random bits as 22 to 128 base64url characters. The old server makes it for this export (`createMoveId`) and stores it with the CID of the manifest
- a **manifest** whose CID (`manifestCid`) identifies exactly this export
- the **mark** on every access right that [waits for the owner's confirmation](layer-records.md#waiting-for-confirmation)

## Finding the old server

The new server finds the old one **only through the owner's current declaration** and the DID document that it names, never through an address in the export. It MUST use HTTPS, MUST refuse private, loopback and link-local network addresses, also after resolving a name, and MUST NOT follow a redirect. `findMoveSource` gives the answer:

| Result | The declaration | The new server |
| --- | --- | --- |
| `ask` | Names another server | Calls it, at the address given |
| `recovery` | There is none, or it has no `service` | Makes no call: see [recovery](#recovery) |
| `here` | Names the new server already | Reads what its own write did: see [the write](#the-write-of-the-new-server) |
| `invalid` | Is not valid, or its endpoint is not a plain `https:` address | Makes no call and writes nothing |

The package cannot resolve names, so the check of network addresses is the server's own.

## Authentication

The call needs AT Protocol **service authentication** with a token signed by the **owner's** account:

| Claim | Value |
| --- | --- |
| `iss` | The owner: it MUST equal the `owner` parameter |
| `aud` | The old server's DID, `#` and service ID, as named in the declaration |
| `lxm` | The name of this method |
| `exp` | Not passed |
| `jti` | Not used before |

The new server gets the token from the owner's PDS, with the owner's sign-in there. This proves that the owner is moving to this server. The new server's own token, or knowing the move ID, is not enough.

For this it needs the owner's OAuth permission, with any audience, because the old server is not known in advance ([Permission spec](https://atproto.com/specs/permission)):

```text
rpc:org.example.layer.confirmMove?aud=*
```

The package exports it as `MOVE_SCOPE`. Ask for it only when the owner starts a move.

The old server checks the token with `checkMoveToken` **before it reads any data of the account**. The key is `#atproto` of the owner's DID document, and the algorithm `ES256K` or `ES256`. A `typ` other than `JWT` is refused; a token may have none.

## The call

A procedure on the old server, with the parameter `owner`. It is a procedure because a positive answer also holds the move.

| Input | Content |
| --- | --- |
| `moveId` | From the manifest of the export |
| `manifestCid` | The exact export that was imported and checked |
| `newService` | The new server's DID, `#` and service ID |

A request without this form (`checkMoveRequest`) is refused with `InvalidRequest`.

The answer has one of two forms:

| Field | Positive | Negative |
| --- | --- | --- |
| `open` | `true` | `false` |
| `heldUntil` | 5 minutes ahead | left out |
| `declarationCid` | The version of the owner's declaration that the old server sees now | left out |

The negative answer is exactly `{"open": false}`, with no reason. It covers: an unknown or cancelled move, a cancel that is not settled, another export, data that changed since the export, another move of the owner that is confirmed, a hold for another `newService`, an owner that the server does not know, and a declaration that is missing, is invalid, has no `service` or names another server.

| Error | When |
| --- | --- |
| `AccountUnavailable` | The old server cannot check now, for example because the owner's PDS is down. The new server may try again. Nothing is held |
| Authentication errors, rate limit error, `InvalidRequest` | As for every method |

**Only `open: true` allows a planned move.** Every error, timeout, unknown or incomplete answer and `open: false` leaves access rights off. `readMoveAnswer` takes the body of a successful response, or `undefined` for anything else.

## What the old server does

It handles the calls, changes and cancels of one owner **one at a time**, and stores each step before it acts on it.

For a call, in this order:

1. The rate limit.
2. The token.
3. The form of the request.
4. Its stored state of the owner's moves.
5. The current declaration and its CID, read from the PDS. If that fails: `AccountUnavailable`.
6. `answerMove` decides. A positive answer comes with a **hold**, which the server stores before it answers. It also keeps every `newService` that ever got a positive answer for the move.

### The hold

A positive answer holds the move for its `newService` until `heldUntil`, 5 minutes later. Until then another `newService` gets `open: false`, and the old server **refuses to cancel**. Repeating the same call gives a fresh `heldUntil`, so a retry is safe.

### No changes after confirming

From its first positive answer, the old server **accepts no changes** until the move is cancelled by a successful declaration write (`acceptsChangesDuringMove`). `requestChange` then answers `AccountUnavailable`, and so do the [inbox](inbox.md) procedures `setSender`, `setSenderRule` and `deleteReceivedCopy`. **Time alone does not lift this**, also after `heldUntil`: the new server's write could still arrive. A move that was given up stays stopped until the owner cancels it.

### Cancelling

`cancelMove` says what to do:

| Case | The old server |
| --- | --- |
| No positive answer was ever given | Marks the move cancelled. No declaration write is needed |
| `heldUntil` has not passed | Refuses |
| Confirmed, and the hold is over | Cancels by writing the declaration, as below |

1. It stores that the move is being cancelled. From now on it answers `open: false`.
2. It reads the declaration. If `service` names a `newService` that got a positive answer, **the move has happened**: the cancel ends without a write, and the old server does what follows [a finished move](#after-a-finished-move).
3. If `service` names itself, it writes `renewDeclaration`, the same declaration with a later `updatedAt`, with `swapRecord` set to the CID that it read.
4. If the write succeeds, the move is cancelled and changes are accepted again. A late write of the new server must now fail.
5. If the write fails, or its result is unknown, it goes back to step 2.

Until this is settled it accepts no changes. If the declaration names neither itself nor a confirmed new server, it stays stopped.

The old server SHOULD also read the declaration from time to time while a move is confirmed, to learn that it has happened.

### After a finished move

Once the old server reads that the declaration names a `newService` that got a positive answer, **the move has happened**, whether it reads this during a cancel or at another time. Then it:

1. **Stops serving the account**: reads as well as changes. Its copy is out of date from now on.
2. Deletes the account's data after 30 days, or earlier when the owner asks.
3. Leaves the declaration **unchanged**, because `service` names the new server.

## The write of the new server

1. It stores the positive answer before it uses it. The answer belongs to one import.
2. It reads the declaration. It goes on only if the CID is `declarationCid` and `heldUntil` has not passed; if time ran out, it asks again.
3. It writes `takeOverDeclaration` (its `service` and new key; the old keys stay listed and end now) with `swapRecord` set to `declarationCid`. It stores that it writes before it does.
4. **If it does not know whether a write worked, it reads the declaration before it does anything else.** The same applies after a negative answer or an error while an earlier write is unsettled, because a slow write may have arrived.
5. It accepts changes only once it knows that the declaration names it. Then the confirmed access rights are on.

Without a successful write it changes nothing by itself. The owner may choose a [recovery](#recovery).

**A mark in the manifest wins:** an access right that the manifest marks as waiting for the owner's confirmation stays off, also after a positive answer.

## Recovery

When there is no declaration, or it has no `service`, there is no old server to ask: the owner has left their layer. A planned move is not possible. The new server makes no call, then writes `takeOverDeclaration`, which adds its `service` and key and keeps the old keys listed. **Access rights stay off until the owner confirms them.**

If the owner chooses a recovery after a planned move did not finish, the new server MUST discard the stored positive answer **before** it writes, so that the declaration naming it afterwards never turns access on.

## Leaving and finishing

- An owner who wants to delete their data and leave during an open move MUST cancel the move first.
- [After a finished move](#after-a-finished-move), the old server deletes its data **without changing the declaration**.

## Logging

**Never log the `moveId`**, in either server: no request bodies, error reports or traces that hold it.

## Test vectors

In the types package, under `vectors/move/`. The keys are public test keys.

| File | Content |
| --- | --- |
| `requests.json` | `inputs` with `name`, `input` and `valid` or `malformed`; `outputs` and `errors`, each with the `body` of a response and how it is read |
| `auth.json` | `cases` with `name`, `token`, `didDocument`, `audience`, `owner`, `now`, `usedIds` and the expected result of `checkMoveToken` |
| `state.json` | `service` (the old server), `move` (what it has stored at the start of each case) and `cases`, each with `name` and `steps` |

The steps of `state.json`, in order:

| `do` | Meaning |
| --- | --- |
| `ask` | A call at `now` with `request`, while the declaration is `declaration`. `expected` is the answer. Store its hold |
| `cancel` | The owner cancels at `now`. `expected` is `refused`, `cancel` (cancelled at once) or `write` (being cancelled) |
| `cancel-written` | The declaration write of the cancel succeeded |
| `edit` | The data changed |
| `change` | `expected`: whether the old server accepts changes |
