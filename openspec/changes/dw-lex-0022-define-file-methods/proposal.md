# Proposal

Task: **DW-LEX-0022 — Define getFile and uploadFile for files of private items (stage 4)**

## Why

Private items can refer to files, and `docs/spec.md` ("API") names `getFile` and `uploadFile` with their main rules, but no Lexicon, limit or lifetime exists for them. Version 0.1 needs connected services to read and upload these files, without letting anyone reach a file by guessing its hash.

## What Changes

- New query `org.example.layer.getFile` and procedure `org.example.layer.uploadFile` (group `stage-4`), both with service authentication and binary bodies.
- New errors `FileTooLarge`, `UploadLimitReached` and `InvalidFile`, which the spec does not have.
- Rules for files in `requestChange`: which new file references are allowed, when a held file becomes permanent, and when a file is removed. A new file in a public record is refused with `ChangeNotAllowed` in this version.
- Upload limits and hold time.
- Rule functions and constants in the types package, test vectors in `vectors/files/`, and the rules in `docs/files.md`.
- Release of package version 0.11.0. Nothing is published to the network (DW-LEX-0020).

Mail gets no attachments, and `org.example.message` gets no file field.

## Capabilities

### New Capabilities

- `file-uploads`: uploading a file for a later change: who may, how long it is held, and the limits.
- `file-reads`: reading a file that the current version of a readable private item uses.
- `file-references`: which files a change request may refer to, what keeps a file stored, and when it is removed.

### Modified Capabilities

- `registry-site`: the served documents include the files document.

## Impact

- `lexicons/org/example/layer/getFile.json` and `uploadFile.json` (new); `requestChange.json` (descriptions only, no schema change); `lexicons/status.json`.
- `packages/lexicons/`: new `src/files.ts`, exports, examples, vectors, tests, README, `dist/`, version.
- `scripts/vectors/files.mjs`; `apps/registry/src/` (document list and rules map).
- `docs/files.md` (new), links and notes in `layer-methods.md`, `layer-records.md`, `entity-uri.md`, `move.md`, root `README.md`; `CHANGELOG.md`; `lexicons-released/`.
- No new dependency. The rows for both types are already in `docs/reuse.md`.
