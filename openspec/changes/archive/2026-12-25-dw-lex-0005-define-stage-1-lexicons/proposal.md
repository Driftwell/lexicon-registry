# Proposal: DW-LEX-0005 — Define the stage 1 Lexicons: license, origin tag, editor, images and address proof

## Why

The blog (stage 1) cannot write license statements, copy records, origin tags or editor listings without these types, so they ship first. `lexicons/` holds no Lexicon yet.

## What Changes

- Four record Lexicons, group `stage-1`, state `ready`: `org.example.license.statement`, `org.example.license.copy`, `org.example.content.origin`, `org.example.layer.editor`.
- Two object Lexicons: `org.example.content.images` (state `draft`) and `org.example.content.addressProof` (state `ready`).
- Rule functions in the types package, with no network calls: license values, statement validity, version matching, origin reading, article comparison, image matching, editor homepage, and signing and checking address proofs.
- Examples, rule tests and generated address proof vectors.
- `docs/public-records.md`, `docs/images.md`, `docs/address-proof.md`; changelog entries.
- Third-party Lexicons added and locked: `at.markpub.markdown`, `site.standard.document`, `site.standard.publication` and what they reference.

Fields the spec does not have (`copy`, `responsible`, `bodyFormats`, `description`, `homepage`, both objects) were added by the task on 2026-12-24.

## Capabilities

### New Capabilities

- `license-records`: license statements and copy records, and the rules for reading and comparing them.
- `content-origin`: origin tags and how apps read them.
- `editor-listing`: the public record that lists an editor.
- `article-images`: keeping the image blobs of a Markdown article and matching them to the text.
- `address-proof`: the signed proof of a blog's address inside its publication record.

### Modified Capabilities

None. The new types follow the existing `lexicon-checks`, `lexicons-package` and `third-party-lexicons` requirements.

## Impact

- New paths under `lexicons/`, `packages/lexicons/{src,test,examples,vectors}`, `scripts/vectors/`, `third-party-lexicons/`, `docs/`; rebuilt `dist/`.
- The package gets new exports (additions only, nothing breaking).
- New runtime dependencies of the package: `@atproto/crypto`, `@atproto/lex-cbor`, a Markdown parser and the SPDX license list.
