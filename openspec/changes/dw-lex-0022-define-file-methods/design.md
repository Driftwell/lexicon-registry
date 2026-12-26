# Design

## Context

See `proposal.md` and the delta specs. The layer methods of DW-LEX-0012 are the pattern: Lexicons under `lexicons/org/example/layer/`, rule functions in `packages/lexicons/src/` without network calls, rules in a document in `docs/`, vectors written by a generator, and a mock server driven by the `Client` of `@atproto/lex`. `requestChange` already declares `FileNotFound`, and its order of checks already has a step for files (step 9 in `docs/layer-methods.md`), with no rules behind it. `task.file` is the one private blob field today. Both rows in `docs/reuse.md` exist.

`@atproto/lex` treats an encoding of `*/*` without schema as binary: the client sends a `Uint8Array` unaltered and returns one, also when the content type is JSON.

## Goals / Non-Goals

**Goals:** every rule that code can check is a function; vectors that any implementation can run; one place (`docs/files.md`) for the whole lifecycle of a file.

**Non-Goals:** a layer server or file store; the export format; partial (range) or resumable downloads and uploads; files of public records; mail attachments; publication.

## Decisions

### Lexicons
`getFile`: query, params `owner` (did), `uri` (uri, max 3072), `cid` (cid), output `{"encoding": "*/*"}`; errors `ItemNotFound`, `FileNotFound`, `AccountUnavailable`. `uploadFile`: procedure, param `owner`, input `{"encoding": "*/*"}`, output JSON `blob` (type `blob`, no `accept` or `maxSize`) and `expiresAt`; errors `ChangeNotAllowed`, `FileTooLarge`, `UploadLimitReached`, `InvalidFile`, `AccountUnavailable`. The response headers cannot be declared in a Lexicon, so the description and document give them. Examples can show only params, JSON output and errors.

### The type belongs to the hold or reference, not to the bytes
A server may store equal bytes once, but keeps the type with each hold, and serves the type of the item's reference. A type stored by hash would leak whether someone already has the file. If one version refers to a CID with two types, `getFile` serves the first one found, always the same. The stored type is `type/subtype` in lowercase without parameters, at most 255 characters.

### Holds and suggestions
A held (pending) request takes over the hold, as a saved one ends it. So a refused suggestion removes its files, as the task asks, while a later new upload of the same bytes is a separate hold and survives. Alternative: keep the hold alive beside the suggestion. Rejected, because a refused file would then stay until `expiresAt`. A second request with the same file needs a new upload or read access.

### Losing access
Holds are deleted when no grant of the caller allows uploading any more, not when one of several grants is removed. Waiting suggestions keep their files until decided; acceptance checks the grant again.

### Order of checks
`getFile`: form, authentication, account, item, file. `uploadFile`: form, authentication, account, grant, size (declared, then while reading), content (`InvalidFile`), limit. In `requestChange` step 9: public record with a new file (`ChangeNotAllowed`), then every new reference usable (`FileNotFound`), then type and size (`InvalidRecord`), so that nothing about a file is told to a caller that may not use it. `accept` and `maxSize` stay in step 8, which looks only at what the caller sent.

### Units
MB is 1,000,000 bytes, as written in the task; the patch limits stay in MiB.

### Package (`src/files.ts`)
`FILE_LIMITS`, `FILE_RESPONSE_HEADERS` with a function for all headers of a file, `fileCid(bytes)`, `normalizeFileType`, `findFileRefs`, `newFileRefs`, `checkNewFiles` (current, next, whether public, usable references; answers `valid`, `ChangeNotAllowed`, `FileNotFound` or `InvalidRecord`), `allowsUpload(terms)` from `grantTerms`, `checkUploadSize`, `fitsUploadLimit`, `holdExpiry`. Storage and removal are the server's work: they are shown by a small in-memory model in the tests, not exported.

### Vectors and tests
`scripts/vectors/files.mjs` computes CIDs and tokens with the libraries directly and writes expected values by hand, into `vectors/files/`: `cases.json` (bytes in base64, CID, reference), `errors.json` (one scenario for each cell of the error table), `auth.json` (service tokens for both methods: issuer, audience, method, expiry, replay, signature, `typ`, run against the internal token check) and `state.json` (steps with expected answers; a case may set smaller limits). `test/files-model.ts` runs `errors.json` and `state.json` with the package functions, and the same model serves the mock server of `test/files-flow.test.ts`.

## Risks / Trade-offs

- [A service uploads a file, then a suggestion, then needs the file again] → it uploads again; documented.
- [A refused too-large upload may reach the client as a broken connection when the server stops reading] → the document says to answer before closing.
- [A grant on public records only allows uploads that no request can use] → harmless: held files are limited and expire.
- [The schema accepts any blob CID] → `checkNewFiles` refuses a reference for which no usable file exists, and `fileCid` makes only raw CIDs.
