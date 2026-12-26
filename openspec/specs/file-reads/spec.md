# file-reads Specification

## Purpose

Lets whoever can read a private item read the files that its current version uses, and nothing more.

## Requirements

### Requirement: getFile reads a file of an item
`getFile` SHALL be a query with service authentication that takes `owner`, `uri` (the `entity://` address of the item) and `cid`, and returns the raw bytes (`*/*`). A `uri` that is not a private item address is refused with `InvalidRequest`. Files of public records are not served.

#### Scenario: Binary data unchanged
- **WHEN** a reader of an item asks for a file of its current version
- **THEN** it gets exactly the uploaded bytes, whose CID equals `cid`

#### Scenario: Public record
- **WHEN** `uri` is an `at://` address
- **THEN** the answer is `InvalidRequest`

### Requirement: Read access to the item covers its current files
A caller who can read the item now SHALL be able to read every file that its current version uses. A grant's `fields` plays no part. The item's copy mode also covers its files.

#### Scenario: Read grant with field limits
- **WHEN** a grant gives write access to `/status` only and the file is in another field
- **THEN** the caller can read the file

#### Scenario: File no longer used
- **WHEN** a saved change removes the reference to a file
- **THEN** `getFile` for it through this item gives `FileNotFound`

### Requirement: Errors do not reveal files or items
`getFile` SHALL answer `ItemNotFound` when the item is missing, belongs to another owner or no grant lets the caller read it; `FileNotFound` when the current version of a readable item does not use the file; and `AccountUnavailable` as the other layer methods. It declares no other error.

#### Scenario: Guessed CID
- **WHEN** a reader of one item asks through it for the CID of a file of another item
- **THEN** the answer is `FileNotFound`, the same as for a CID that exists nowhere

#### Scenario: No grant
- **WHEN** the caller cannot read the item
- **THEN** the answer is `ItemNotFound`

### Requirement: Files are served only as downloads
A successful answer MUST carry the stored content type of the item's reference, `Content-Length`, `X-Content-Type-Options: nosniff`, `Content-Disposition: attachment`, `Content-Security-Policy: default-src 'none'; sandbox` and `Cache-Control: no-store`. The caller SHOULD check that the bytes match the CID.

#### Scenario: An HTML file
- **WHEN** the file is stored as `text/html`
- **THEN** the answer has that type and all the headers above, so a browser does not run it
