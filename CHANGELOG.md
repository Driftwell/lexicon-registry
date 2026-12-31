# Changelog

Changes to published paths and types.

## Unreleased

### Added

- The repository and `@driftwell/lexicons` are licensed under Apache-2.0: `LICENSE` at the root and in the package, and `"license": "Apache-2.0"` in every `package.json`.
- `THIRD-PARTY-NOTICES.md` in the package, with the notices of the third-party Lexicons that its generated code is made from. They keep their own licenses.

## 0.12.0 - 2026-12-26

### Added

- The queries `org.example.layer.listNotices`, `listReceivedCopies`, `getReceivedCopy`, `listSenders` and `getSenderRule`, the procedures `org.example.layer.setSender`, `setSenderRule` and `deleteReceivedCopy`, and the private records `org.example.layer.receivedCopy`, `deletedMarker`, `notice`, `senderDecision` and `senderRule` (group `stage-5`, state `ready`), with the new error `CopyNotFound`.
- The exports `INBOX_METHODS`, `COPY_SCOPE`, `inboxTypes`, `isReceivedCopyUri`, `placeNotice`, `NoticePlacement`, `isListedRequest`, `isInboxNotice` and `isDeletedMarker` of `@driftwell/lexicons`, and the exports of the new types under `org.example` and `layer`.
- Test vectors in `packages/lexicons/vectors/inbox/`.
- `docs/inbox.md`, served by the registry site at `/docs/inbox`.

### Changed

- `PROTECTED_TYPES` also holds the five new record types, so `isProtectedType`, `checkGrant`, `checkConnectRequest` and `checkChangeRequest` refuse them.
- `docs/connect.md` names the methods that each owner-only permission opens. The connect request did not change.

## 0.11.0 - 2026-12-26

### Added

- The query `org.example.layer.getFile` and the procedure `org.example.layer.uploadFile` (group `stage-4`, state `ready`), with the new errors `FileTooLarge`, `UploadLimitReached` and `InvalidFile`.
- The exports `FILE_LIMITS`, `FILE_RESPONSE_HEADERS`, `fileResponseHeaders`, `fileCid`, `normalizeFileType`, `allowsUpload`, `checkUploadSize`, `fitsUploadLimit`, `holdExpiry`, `findFileRefs`, `newFileRefs`, `checkNewFiles`, `FileRef`, `UploadSizeCheck` and `NewFilesCheck` of `@driftwell/lexicons`, and the exports of the two new types under `org.example` and `layer`.
- Test vectors in `packages/lexicons/vectors/files/`.
- `docs/files.md`, served by the registry site at `/docs/files`.

### Changed

- `org.example.layer.requestChange` has rules for files: a new file in a private item must be held by the caller or readable by it, with the same type and size (`FileNotFound`, `InvalidRecord`), and a new file in a public record is refused with `ChangeNotAllowed`. Only its descriptions changed, not its schema.

## 0.10.0 - 2026-12-25

### Added

- The query `org.example.layer.getSignedCopy`, the procedure `org.example.layer.notify` and the private records `org.example.message`, `org.example.mail.sent` and `org.example.mail.state` (group `stage-5`, state `ready`).
- The definitions `signedCopy`, `copyBundle`, `bundleDeclaration` and `bundleIdentity` in `org.example.layer.defs`.
- The exports `checkSignedCopy`, `signCopy`, `verifySignedCopy`, `SignedCopy`, `CopySigner`, `SignedCopyFailure`, `SignedCopyCheck`, `SignedCopyVerification`, `verifyCopyBundle`, `CopyBundleCheck`, `CopyBundleFailure`, `checkNoticeRequest`, `checkNoticeToken`, `findNoticeTarget`, `NOTICE_LIMITS`, `NOTICE_SCOPE`, `NoticeRequest`, `NoticeTokenCheck`, `NoticeTokenFailure`, `NoticeTarget`, `checkMessage`, `checkSendRecord`, `checkMessageState`, `latestStates`, `MAIL_LIMITS`, `MessageCheck`, `SendRecordCheck` and `NEVER_SHARED_TYPES` of `@driftwell/lexicons`, and the exports of the new types under `org.example`, `layer`, `mail` and `message`.
- Test vectors in `packages/lexicons/vectors/signed-copy/`, `vectors/notify/` and `vectors/mail/`.
- The formats and rules in `docs/signed-copies.md` and `docs/mail-records.md`.

### Changed

- The package needs Node.js 22.18 or later (was 22), and has the new dependencies `@atproto/repo` and `@did-plc/lib`.
- `checkChangeRequest` has a new result, `never-shared`, for a `share` of an `org.example.mail.sent` or `org.example.mail.state` item. A layer refuses it with `ChangeNotAllowed`.
- The description of `org.example.layer.defs#signature` also covers signed copies. Its schema did not change.
- `recordCid`, and so every check that uses it, refuses a `$bytes` in the URL-safe alphabet of base64. It was accepted before on some runtimes and refused on others.
- `recordCid`, and so every check that uses it, refuses a `$bytes` with incomplete padding, such as `AA=`. It was accepted before, as `AA==`.

## 0.9.0 - 2026-12-25

### Added

- The procedure `org.example.layer.confirmMove` (group `stage-4`, state `ready`), by which the new layer server of a planned move asks the old one.
- The exports `MOVE_LIMITS`, `MOVE_SCOPE`, `createMoveId`, `isMoveId`, `checkMoveRequest`, `MoveRequest`, `readMoveAnswer`, `MoveAnswer`, `answerMove`, `StoredMove`, `MoveHold`, `cancelMove`, `acceptsChangesDuringMove`, `checkMoveToken`, `MoveTokenCheck`, `MoveTokenFailure`, `findMoveSource`, `MoveSource`, `takeOverDeclaration` and `renewDeclaration` of `@driftwell/lexicons`, and the exports of the new type under `org.example` and `layer`.
- Test vectors in `packages/lexicons/vectors/move/`.
- `docs/move.md`, served by the registry site at `/docs/move`.

## 0.8.0 - 2026-12-25

### Added

- The public record `org.example.registry.service`, by which an operator lists a service, and the public queries `org.example.registry.searchServices` and `org.example.registry.getServices` (group `registry`, state `ready`).
- The definitions `serviceResult` and `activeService` in `org.example.registry.defs`.
- The exports `checkServiceRecord`, `ServiceRecordCheck` and `isServiceResultConsistent` of `@driftwell/lexicons`, and the exports of the three new types under `org.example` and `registry`.
- Third-party Lexicons `community.lexicon.app.profile`, `community.lexicon.app.entry` and `community.lexicon.app.defs`, exported as `community.lexicon.app`.
- Test vectors in `packages/lexicons/vectors/registry-services/`.
- `docs/service-listing.md`, with the proof rules, served by the registry site at `/docs/service-listing`, and the service result in `docs/registry-queries.md`.

## 0.7.0 - 2026-12-25

### Added

- The queries `org.example.layer.getItem`, `org.example.layer.listShared`, `org.example.layer.getRequest` and `org.example.layer.listGrants`, and the procedure `org.example.layer.requestChange` (group `stage-4`, state `ready`).
- The exports `writePatch`, `readPatch`, `applyPatch`, `patchAllowedByFields`, `InvalidPatchError`, `PATCH_LIMITS`, `PatchOperation`, `isRequestId`, `checkChangeRequest`, `compareRequests`, `readCurrentCid`, `ChangeRequest`, `ChangeRequestCheck`, `ChangeOperation`, `RequestFacts`, `changeSummary`, `changeSummaryFromHistory`, `changeSummaryBytes`, `signChange`, `verifyChange`, `ChangeSummary`, `SummaryFields` and `ChangeSigner` of `@driftwell/lexicons`, and the exports of the five types under `org.example` and `layer`.
- Test vectors in `packages/lexicons/vectors/change-requests/`.
- `docs/layer-methods.md`, served by the registry site at `/docs/layer-methods`.
- Examples of a procedure are checked in the installed package too.

## 0.6.0 - 2026-12-25

### Added

- The connect request, its checks and its response: the exports `findConnectPage`, `connectUrl`, `createConnectRequest`, `readConnectIssuer`, `checkConnectRequest`, `buildConnectResponse`, `readConnectResponse`, `CONNECT_REQUEST_TYP`, `CONNECT_REQUEST_PARAMETER`, `CONNECT_LIMITS`, `OWNER_PERMISSIONS`, `OwnerPermission`, `ConnectTypeRequest`, `ConnectMethodRequest`, `ConnectSigner`, `ConnectPage`, `ConnectRequest`, `ConnectFailure`, `ConnectCheck` and `ConnectResult` of `@driftwell/lexicons`.
- Test vectors in `packages/lexicons/vectors/connect/`.
- `docs/connect.md`, served by the registry site at `/docs/connect`.
- The commands `pnpm run publish-lexicons`, `pnpm run check-published` and `pnpm run check-records`. Publishing sets types in `lexicons/status.json` to `published`, with `uri` and `cid`. Nothing has been published.
- `docs/publishing.md` and `docs/check-template.md`.

## 0.5.0 - 2026-12-25

### Added

- The public record `org.example.layer.declaration` and the private records `org.example.layer.grant`, `org.example.layer.change`, `org.example.layer.suggestion`, `org.example.layer.publication` and `org.example.task` (group `stage-4`, state `ready`).
- The definitions `proposedGrant` and `signature` in `org.example.layer.defs`.
- The exports `readDeclaration`, `findDeclaredKey`, `checkGrant`, `grantTerms`, `PROTECTED_TYPES`, `isProtectedType`, `isHistoryRecord`, `isSuggestion`, `isPublication`, `DeclarationReading`, `GrantCheck`, `GrantTerms`, `GrantOperation` and `CopyMode` of `@driftwell/lexicons`, and the exports `task` and those of the new types under `org.example` and `layer`.
- Test vectors in `packages/lexicons/vectors/layer-records/`.
- `docs/layer-records.md`, served by the registry site at `/docs/layer-records`.

## 0.4.0 - 2026-12-25

### Added

- The records `org.example.vouch.person`, `org.example.vouch.accept` and the private item `org.example.vouch.ignore` (group `vouch`, state `ready`).
- The queries `org.example.vouch.getPaths`, for the viewer only, and `org.example.vouch.getCounts`, public, both with the error `TemporarilyUnavailable` (group `vouch`, state `ready`).
- The exports `checkVouch`, `vouchExpiryLimit`, `VouchCheck`, `VouchToCheck` and `AcceptanceToCheck` of `@driftwell/lexicons`, and the exports of the five types under `org.example` and `vouch`.
- Test vectors in `packages/lexicons/vectors/vouch/`.
- `docs/vouches.md`, served by the registry site at `/docs/vouches`.
- Examples of a method can show one of its errors in an `error` part.

## 0.3.0 - 2026-12-25

### Added

- The object `org.example.layer.defs` with `itemRef`, a reference to one version of a private or public item (group `stage-4`, state `ready`).
- The exports `parseEntityUri`, `formatEntityUri`, `isEntityUri`, `InvalidEntityUriError`, `EntityUriParts`, `isItemUri` and `recordCid` of `@driftwell/lexicons`, and the exports of the new type under `org.example` and `layer`.
- The dependency `@atproto/syntax` 0.8.0 of the package.
- Test vectors in `packages/lexicons/vectors/entity-uri/` and `packages/lexicons/vectors/cid/`.
- `docs/entity-uri.md`, with the rules of `entity://` addresses and record CIDs, served by the registry site at `/docs/entity-uri`.

## 0.2.0 - 2026-12-25

### Added

- The public queries `org.example.registry.searchEditors`, `org.example.registry.getEditors` and `org.example.registry.listEditorVersions` of an editor registry, and the editor result that they share in `org.example.registry.defs` (group `registry`, state `ready`).
- The export `isEditorResultConsistent` of `@driftwell/lexicons`, and the exports of the four types under `org.example` and `registry`.
- Test vectors in `packages/lexicons/vectors/registry-editors/`.
- `docs/registry-queries.md`, served by the registry site at `/docs/registry-queries`.
- The registry site and API in `apps/registry/`, with the paths `/lexicons/<type name>`, `/docs/<name>`, `/search`, `/before-you-create`, `/api/search` and `/xrpc/com.atproto.lexicon.resolveLexicon`.
- `docs/registry-site.md` and `scripts/test-docker.sh`.

## 0.1.0 - 2026-12-25

### Added

- The layout that other projects point to: `lexicons/`, `packages/lexicons/` with `dist/`, `examples/` and `vectors/`, `docs/` and `apps/registry/`.
- The package `@driftwell/lexicons` (working name, private), with the types and validator of `com.atproto.repo.strongRef` as `com.atproto.repo.strongRef`.
- `namespace.json` (the namespace of our types) and the command `pnpm run set-namespace <new>`.
- `lexicons/status.json`: the publishing group and state of each of our types.
- `lint-exceptions.json`, `docs/conventions.md` and the folder `scripts/vectors/` for test vector generators.
- Checks of our Lexicons: names and status, lint, examples, breaking changes against `lexicons-released/`, generated vectors. A publish guard in `scripts/lib/publish-guard.mjs`.
- The records `org.example.license.statement`, `org.example.license.copy`, `org.example.content.origin` and `org.example.layer.editor` (group `stage-1`, state `ready`).
- The objects `org.example.content.images` (state `draft`) and `org.example.content.addressProof` (state `ready`).
- Exports of `@driftwell/lexicons`: the types and validators under `org.example`, and under `at.markpub` and `site.standard`; `isLicenseValue`, `ALL_RIGHTS_RESERVED`, `statementCounts`, `appliesToVersion`, `readOrigin`, `isArticleModified`, `matchImages`, `isHomepageUrl`, `ADDRESS_PROOF_PROPERTY`, `isProofAddress`, `readAddressProof`, `signAddressProof` and `checkAddressProof`, with their types.
- Third-party Lexicons: `at.markpub.markdown`, `at.markpub.text`, `site.standard.document`, `site.standard.publication`, `site.standard.theme.basic`, `site.standard.theme.color` and `com.atproto.label.defs`.
- Test vectors in `packages/lexicons/vectors/address-proof/`.
- `docs/public-records.md`, `docs/images.md` and `docs/address-proof.md`.
- The description of `org.example.content.images` says that it is a draft.
- Exports `license`, `content` and `layer`: our types and validators without the namespace.
- The Lexicon JSON of our types in `packages/lexicons/dist/lexicons/`, and the exports `@driftwell/lexicons/lexicons/*` and `@driftwell/lexicons/vectors/*`.
- The guide `packages/lexicons/README.md`, the command `pnpm run release <version>`, `lexicons-released/`, and `scripts/test-install.sh`, which installs the package from a commit.
