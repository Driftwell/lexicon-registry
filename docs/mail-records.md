# Mail records

The private records of mail: the message, the send record and the message state. Every mail service and layer server uses the same fields and limits, so that one mail app can take over from another. Names of our types are given without the prefix of our namespace (see `namespace.json`). The background is in [the spec](spec.md#5-mail). These rules were chosen on 2026-12-24 and can change until the types are published to the network.

All three are private items with a `tid` key, kept in the owner's layer under an [`entity://` address](entity-uri.md) and included in every export.

The types package has a function for each rule that code can check. None of them uses the network.

## Message: `message`

| Field | Required | Content |
| --- | --- | --- |
| `to` | yes, may be empty | DIDs of the recipients. Never handles, because handles change |
| `cc` | no | The same rules as `to` |
| `subject` | no | Short text |
| `text` | yes | Plain text |
| `reply` | no | `root` and `parent`, each a `layer.defs#itemRef`: the `entity://` address and CID of the first message of the thread and of the one replied to. It is not `com.atproto.repo.strongRef`, which cannot point to a private item |
| `createdAt` | yes | Set by the sender. A claim, not proof of time |

With only Bcc recipients, `to` is empty and there is no `cc`, or an empty one.

A message has **no attachments** in this version, and its text is plain. People can include links. Markdown may come later as an optional field.

A message **MUST NOT have a Bcc field or anything that hints at one**, such as a recipient count: every recipient gets the same record.

## Limits

| What | Limit |
| --- | --- |
| Entries of `to`, and of `cc` | 50 |
| Recipients of one message, To, Cc and Bcc together | 50 |
| `subject` | 300 characters (graphemes) and 3,000 bytes in UTF-8 |
| `text` | 100,000 bytes in UTF-8 |

The message cannot show how many Bcc recipients there are, so **only the sender's mail app can check the total**. It does so on the send record (`checkSendRecord`). `checkMessage` also refuses `to` and `cc` with more than 50 entries together.

`checkMessage` answers `valid`, `malformed`, `too-many-recipients` or `unknown-field`. It is for whoever **writes** a message: it refuses any field that is not listed here, at every level, so that nothing like `bcc` can be added. A **reader** ignores fields that it does not know.

## Final messages

**A sent message is final.** A mail app never edits one. A correction is a new message.

Later versions of the type may only add optional fields.

## Send record: `mail.sent`

One per message, written **before** the message exists. **It names Bcc recipients, and it is never shared.**

| Field | Required | Content |
| --- | --- | --- |
| `messageCid` | yes | CID of the message, computed before sending (`recordCid`) |
| `messageUri` | no | `entity://` address of the message, added after the layer has created it |
| `requestId` | yes | `requestId` of the request that creates the message |
| `recipients` | yes | 1 to 50, one for each recipient |
| `createdAt`, `updatedAt` | yes | Date and time |

| Field of a recipient | Content |
| --- | --- |
| `did` | The recipient |
| `role` | `to`, `cc` or `bcc` |
| `requestId` | `requestId` of the request that shares the message with them |
| `state` | `sending`, `waiting` (for the owner to confirm), `sent`, `refused` or `failed` |

`checkSendRecord` answers `valid`, `malformed` or `too-many-recipients`.

## Send flow

1. Make the message and compute its CID.
2. Write the send record, with a new `requestId` for the message and one for each recipient, every `state` as `sending`.
3. Ask the layer to create the message with [`layer.requestChange`](layer-methods.md#ask-for-a-change-layerrequestchange), and add `messageUri` to the send record.
4. For each recipient, one `share` request with the proposed grant `{"audience": <their DID>, "access": "read", "copy": "delivered"}`. The owner confirms each one unless the service's own grant lists `share`.
5. Keep `state` up to date with `layer.getRequest`.

A step whose answer was lost is sent again with the same `requestId`, so nothing is made twice.

## Message state: `mail.state`

One per received message.

| Field | Required | Content |
| --- | --- | --- |
| `message` | yes | `layer.defs#itemRef`: the `entity://` address and CID of the message |
| `read`, `archived` | yes | Booleans |
| `updatedAt` | yes | When it was written |

If two records exist for one message, **the newest `updatedAt` counts** (`latestStates`). Messages are told apart by their address. Of two records with the same time, the later one in the list counts.

## Never shared

`mail.sent` and `mail.state` live in the owner's layer, so that another mail app can take over. They are **normal types**, not [types of the layer](layer-records.md#protected-types): the owner can approve them on [`/connect`](connect.md) like any other. A grant on messages does not cover them.

They are **never shared**. A layer refuses a `share` request for one with `ChangeNotAllowed` (`checkChangeRequest` answers `never-shared`; the types are in `NEVER_SHARED_TYPES`).

## Test vectors

In the types package, under `vectors/mail/`. `cases.json` has a list, `cases`, each with a `name`, a `type`, a `record` in its JSON form, `check`, the result of the rule function of its type, and, when that is not `valid`, the `reason` in words. The cases of `checkShare` have an `input` of `requestChange` and the `check` result of its form.
