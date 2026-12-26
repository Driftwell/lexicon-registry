# file-uploads Specification

## Purpose

Lets a connected service upload a file for an owner, held for a short time until a change request puts it into a private item.

## Requirements

### Requirement: uploadFile takes raw bytes
`uploadFile` SHALL be a procedure with service authentication that takes the `owner` parameter and the file as the raw body (`*/*`) with `Content-Type`. It SHALL answer `blob`, the normal blob reference (CIDv1 of codec raw over SHA-256 of the bytes, type and size), and `expiresAt`. A missing or unusable content type is refused with `InvalidRequest`.

#### Scenario: Upload
- **WHEN** a service with a suitable grant uploads bytes
- **THEN** it gets a reference whose CID and size match the bytes, and the time when the hold ends

#### Scenario: Corrected type
- **WHEN** the server finds another content type in the bytes than was declared
- **THEN** it MAY return that type in `blob`, and the caller uses the reference unchanged

### Requirement: Uploading needs a grant that can add a file
The caller MUST have an active grant of this owner with `write` or `suggest` access and `create` or `update` in its operations. Otherwise the answer is `ChangeNotAllowed`. `AccountUnavailable` applies as for the other layer methods, also while a confirmed move stops changes.

#### Scenario: Read or delete only
- **WHEN** the caller's only grant has `read` access, or only the operation `delete`
- **THEN** the answer is `ChangeNotAllowed` and nothing is kept

#### Scenario: Imported access not yet confirmed
- **WHEN** the caller's grant waits for the owner's confirmation
- **THEN** the answer is `AccountUnavailable`

### Requirement: An uploaded file is held, not saved
An upload SHALL be kept for this caller and this owner only, readable by nobody, and deleted at `expiresAt`. The hold is 24 hours by default and never less than 1 hour. Uploading the same bytes again extends it and never shortens it.

#### Scenario: Not even the uploader
- **WHEN** the uploader asks `getFile` for a file that no item uses yet
- **THEN** it gets no file

#### Scenario: Never used
- **WHEN** `expiresAt` passes and no item or waiting suggestion uses the file
- **THEN** the file is removed and a request that refers to it gets `FileNotFound`

### Requirement: An upload reveals nothing about other files
The answer and the limits MUST NOT depend on whether the owner or another caller already has the same bytes. The full upload is always needed, and the content type of one upload or item never changes that of another.

#### Scenario: Owner already has the file
- **WHEN** a caller uploads bytes that an item of the owner already uses
- **THEN** the answer is the same as for new bytes

### Requirement: Losing access deletes held files
When the caller no longer has any grant that allows uploading for this owner, because it was removed, expired or the service was disconnected, the server SHALL delete the caller's held files at once.

#### Scenario: Grant removed between upload and use
- **WHEN** the grant is removed after an upload and a new grant is given later
- **THEN** a request that refers to the upload gets `FileNotFound`

### Requirement: File size is limited
A server SHALL accept files of at least 10,000,000 bytes; its maximum is 50,000,000 bytes by default. It MUST stop reading at its limit and answer `FileTooLarge`. An empty file, or a body whose length differs from the declared one, gets `InvalidFile`.

#### Scenario: Too large
- **WHEN** the body is longer than the server's maximum
- **THEN** the answer is `FileTooLarge` and nothing is kept

#### Scenario: Empty
- **WHEN** the body is empty
- **THEN** the answer is `InvalidFile`

### Requirement: Stored files of a caller are limited
For each caller and owner, at most 100 files and 100,000,000 bytes SHALL be held. The files that the caller's waiting suggestions keep count too, and each distinct file counts once. An upload over either limit gets `UploadLimitReached`.

#### Scenario: Suggestions fill the limit
- **WHEN** the caller's waiting suggestions keep as many files as the limit allows
- **THEN** the next upload of another file gets `UploadLimitReached`, and succeeds after one suggestion is decided and its file is no longer counted

#### Scenario: Same bytes at the limit
- **WHEN** the caller is at the limit and uploads a file that already counts
- **THEN** the upload succeeds
