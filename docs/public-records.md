# Public records

The rules of the four records that the blog writes in stage 1: license statements, copy records, origin tags and editor listings. Names are given without the prefix of our namespace (see `namespace.json`). The spec is [`spec.md`](spec.md).

The rule functions named here are exported by the types package. They load nothing from the network: the caller fetches the records, checks them with the validators and passes them in.

## License statement: `license.statement`

How others may reuse one exact version of a public record. Key: `tid`.

| Field | Required | Content |
| --- | --- | --- |
| `subject` | yes | `com.atproto.repo.strongRef`: URI and CID of the licensed version |
| `license` | yes | See [License values](#license-values) |
| `attribution` | no | How to credit the author |
| `createdAt` | yes | |

- It counts only if it is in the same account as the subject (`statementCounts`). Both addresses must name the account by DID.
- It applies to one version: URI and CID must both be those of the version shown (`appliesToVersion`). Each new version needs its own statement, which editors SHOULD add from the owner's default.
- With no statement, apps MUST NOT assume that reuse is allowed.

## License values

`license` is an SPDX license identifier, or `LicenseRef-AllRightsReserved` for "all rights reserved". `isLicenseValue` accepts these and nothing else: identifiers are case-sensitive, deprecated ones are accepted, and expressions such as `MIT OR Apache-2.0` are refused. The schema only limits the length; the SPDX list is in code, so a new identifier needs an update of the `spdx-license-ids` package.

## Copy record: `license.copy`

A server that republishes content MUST publish one. Key: `tid`.

| Field | Required | Content |
| --- | --- | --- |
| `original` | yes | strongRef of the version that was copied |
| `copy` | yes | strongRef of the republished record |
| `author` | yes | DID of the author of the original |
| `license` | yes | See [License values](#license-values) |
| `modified` | yes | Whether the content was changed |
| `createdAt` | yes | |

Compatible apps:

- show the author, a link to the original, the license and any changes, and look up the current handle from the DID;
- compare CIDs: when the record at `original.uri` or `copy.uri` no longer has the CID of the reference, present the copy as modified;
- refuse to republish modified versions of content under a no-derivatives (ND) license;
- require the same license on adaptations of share-alike (SA) content;
- warn owners before publishing that people who already have the content under a Creative Commons license keep their rights, even if the original is deleted.

### When an article is `modified`

`isArticleModified` compares two articles. They are modified when one of these differs:

- the title;
- the description (a missing one is an empty one);
- the Markdown text, compared exactly, and the CID of `textBlob`;
- the image hashes: the CID of `coverImage`, and for each image that the text shows, the CID of its blob in [the images object](images.md).

Nothing else counts, such as `site`, `path`, dates, `tags` or `textContent`, because these differ in a copy or are derived. It raises an error when either body is not `at.markpub.markdown`. For a body with `textBlob`, the caller passes in the text.

## Origin tag: `content.origin`

How one exact version of a public record was made. It is the author's claim, not proof. Key: `tid`.

| Field | Required | Content |
| --- | --- | --- |
| `subject` | yes | strongRef of the tagged version |
| `origin` | yes | `human`, `ai-assisted` or `ai-generated` |
| `responsible` | no | DID of the person or organization responsible for an automated account |
| `createdAt` | yes | |

| Value | Meaning |
| --- | --- |
| `human` | The author states that no generative AI produced the content |
| `ai-assisted` | A person wrote it with help from generative AI |
| `ai-generated` | Generative AI produced most of it |

- A tag applies only to the version with the URI and CID of `subject` (`appliesToVersion`).
- Apps MUST NOT show untagged content as human-made, and MUST treat an unknown value as not stated. `readOrigin` returns `not-stated` for both, never `human`.
- An editor MUST tell the layer when its AI features were used, so that a tag is suggested. The author confirms it.
- An automated account SHOULD name who is responsible for it.
- Apps MUST NOT tag someone's content from an AI detector's result alone.

## Editor listing: `layer.editor`

Lists an editor, so that anyone can build a registry by indexing these records. Key: `tid`.

| Field | Required | Content |
| --- | --- | --- |
| `name` | yes | |
| `version` | yes | |
| `collections` | yes | The record types that it creates or changes, at least one |
| `bundle` | yes | Blob, `application/zip`. At most 5 MB is recommended |
| `bodyFormats` | no | Type names of body formats, such as `at.markpub.markdown` |
| `description` | no | |
| `homepage` | no | `https:` only (`isHomepageUrl`; the schema cannot say it) |
| `createdAt` | yes | |

- There is one record per editor. A new version replaces the record at the same address.
- The PDS may then delete the old bundle. So an app must keep its own copy of a bundle that the owner approved, and must ask the owner before using a new one.
- Two editors are interchangeable only if they support the same body format, not just the same record type.

How an app runs an editor safely is in [the spec](spec.md#editors).

## Fields that the spec does not have

Added on 2026-12-24. They can change until the types are published to the network.

| Field or object | Why |
| --- | --- |
| `license.copy`: `copy`, required | The spec lists only the original, so a reader could not tell which copy the record describes |
| `content.origin`: `responsible` | The spec asks automated accounts to name who is responsible, but gives no field |
| `layer.editor`: `bodyFormats` | The spec says that editors are interchangeable only with the same body format |
| `layer.editor`: `description`, `homepage` | For the editor registry |
| `content.images` (an object, state `draft`) | Keeps the image blobs of an article: [`images.md`](images.md) |
| `content.addressProof` (an object) | Lets the blog service restore addresses: [`address-proof.md`](address-proof.md) |

## Default choices

Choices marked as defaults on 2026-12-24. They can change until the types are published to the network.

- "All rights reserved" is written `LicenseRef-AllRightsReserved`. The license rule accepts it and SPDX identifiers, nothing else.
- `modified` is true when the title, the description, the Markdown text or the image hashes differ. Other fields do not count.
- One record per editor; a new version replaces it at the same address.
- No `maxSize` for the editor bundle in the schema, because a limit that is too low cannot be raised safely later. At most 5 MB is recommended.

Smaller choices of the implementation:

- A different cover image counts as `modified`.
- Deprecated SPDX identifiers are accepted; expressions are not.
- Length limits, which cannot be made stricter later: names 640 bytes and 64 graphemes; `attribution` and `description` 3000 and 300; `version` and `origin` 64 bytes; `license` 128; URLs 2048; lists of type names 100 entries.
