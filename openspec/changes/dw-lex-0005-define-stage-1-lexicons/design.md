# Design

## Context

- `lexicons/` and `lexicons/status.json` are empty. `lexicon-checks` requires lint without warnings, a status entry, and valid and invalid examples per type.
- Code is generated into `packages/lexicons/src/generated/`; hand-written code imports it by module path, so that `set-namespace` keeps working (`docs/conventions.md`).
- `tests/namespace-copy.test.ts` renames the namespace in a copy and runs every check there, so new code, tests and vector generators must survive a rename.
- `scripts/checks.sh` checks vectors before it generates code.
- The generated validators check blob MIME types only in strict mode, which is the default of `safeValidate`.
- `at.markpub.markdown.frontMatter` is an open union, so the article validator does not check our images object inside it.
- The upstream Lexicons and the npm registry were reachable from this machine on 2026-12-25; the CIDs matched `docs/reuse.md`.

## Goals / Non-Goals

**Goals:** the six types, their rules as pure functions, and vectors another implementation can run.

**Non-Goals:** publishing; reading a PDS; the separate image record; the reader test (DW-BLOG-0002); the package release (DW-LEX-0006); deciding between several proofs for one name (service logic).

## Decisions

### Schemas
- Our own `strongRef` use: `com.atproto.repo.strongRef`. `aspectRatio` is a local definition (`width`, `height`, integers from 1), not a Bluesky reference, to avoid pulling in `app.bsky`.
- `license`: `maxLength` 128; `knownValues` `CC0-1.0`, `CC-BY-4.0`, `CC-BY-SA-4.0`, `CC-BY-NC-4.0`, `CC-BY-NC-SA-4.0`, `CC-BY-ND-4.0`, `CC-BY-NC-ND-4.0`, `MIT`, `Apache-2.0`, `LicenseRef-AllRightsReserved`.
- Every free string and list gets a generous limit, because limits cannot be tightened later: name-like texts 640 bytes / 64 graphemes, `attribution` and `description` 3000 / 300, `version` 64, URLs (`homepage`, `src`, `address`) 2048, `collections` and `bodyFormats` 100 type names (format `nsid`).
- No `maxSize` on `bundle` or on item `image`.
- Status: `content.images` is `draft` (the task says so); the other five are `ready`.
- `https:` cannot be expressed in a Lexicon, so it is checked in code and stated in descriptions.

### Third-party Lexicons
Install `at.markpub.markdown`, `site.standard.document` and `site.standard.publication` with `lex install` as the README shows (it also locks `at.markpub.text`, `site.standard.theme.*` and `com.atproto.label.defs`). This lets the tests validate real articles and publications, and gives consumers the types. Alternative: hand-made fixtures only; rejected, they would prove nothing about "stays valid Markpub".

### Rule functions
Plain modules in `packages/lexicons/src/` (license, origin, article, images, editor, address-proof), exported from `index.ts`. They take records and addresses as arguments and do no I/O. Type names come from the generated `$type` constants.

- **SPDX list:** the `spdx-license-ids` package (current and `deprecated.json`), imported as JSON (`resolveJsonModule` if the type check needs it). No `node:` APIs, so browsers can use the package. Expressions (`A OR B`) are not identifiers and are refused.
- **Markdown images:** parse with `mdast-util-from-markdown` plus the GFM extension, and take `image` and `imageReference` nodes. A regular expression would miscount code blocks, escapes and reference images. Raw HTML `<img>` is not "normal Markdown" and is ignored. Addresses are compared as parsed, without normalization.
- **Images result:** lists (`matched`, `unusedItems`, `unmatchedImages`, `problems`), so the caller decides what to do; an unmatched external image is legitimate. Each item is validated on its own against the generated item validator, so one bad item does not hide the others. All images objects in `frontMatter` are read.
- **Text in a blob:** if a body has `textBlob`, the matching function needs the caller to pass the text (no network); comparison treats the `textBlob` CID as part of the text.
- **`modified`:** exact string comparison of title, description (missing = empty) and `text.markdown`; image hashes are the `coverImage` CID and, per shown address, the item's blob CID. The cover counts because it is an image the reader sees and does not have to differ in a copy. `textContent` is derived and ignored.

### Address proof
- Sign with a caller-given signer (`did()`, `sign(bytes)`), which an `@atproto/crypto` keypair satisfies; verify with its `verifySignature` (ECDSA over SHA-256, compact low-S, as AT Protocol uses). DAG-CBOR comes from `@atproto/lex-cbor`. `value` is base64url without padding.
- The bytes are built from the whole stored object minus `sig`, so unknown fields are covered too. An object that already has a `publication` field is rejected.
- The check takes `{ publication record, its URI, acceptedKeys }` and returns either `{ valid: false, reason }` or `{ valid: true, state, serve, reserve: true, address, issuedAt, signedAt }`.
- `https:` is required, as in the task's example. Loosening it later is a code change; tightening it would break signed addresses.

### Vectors
`scripts/vectors/address-proof.mjs` signs with `@atproto/crypto` and `@atproto/lex-cbor` directly (root dev dependencies), not with the package's code, so the tests cross-check two paths and the check does not depend on built output. P-256 test keys are derived from fixed phrases and labeled as test keys; signatures are deterministic (RFC 6979). The type name is written in one piece so a rename regenerates them.

### Dependencies
Exact versions; `@atproto/crypto` 0.5.9 and `@atproto/lex-cbor` 0.1.13 are already in the lock file.

## Risks / Trade-offs

- [A published field or limit cannot be changed] → generous limits; added fields and defaults listed in `docs/public-records.md`; nothing is published here.
- [`content.images` may move to its own record] → it stays `draft`, which the publish guard refuses.
- [A new SPDX identifier is refused until the list is updated] → update the dependency.
- [Markdown flavors differ between renderers] → only standard image syntax counts.
- [The person can delete or roll back a proof] → stated in the description and the document.
