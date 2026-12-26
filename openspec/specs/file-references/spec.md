# file-references Specification

## Purpose

Says which files a change request may put into a private item, what keeps a file stored and when it is removed for good.

## Requirements

### Requirement: New references are found in the changed record
`requestChange` SHALL look at the record after the change and treat as new every blob reference, at any depth, for which the current version has no reference with the same CID, type and size. For `create`, every reference is new. References that stay as they were need no check.

#### Scenario: Unchanged file
- **WHEN** an update changes another field of an item with a file
- **THEN** the file needs no hold and no other access

#### Scenario: Changed type of a present file
- **WHEN** an update changes only the type or size in a present reference
- **THEN** it counts as new and is refused with `InvalidRecord`

### Requirement: A new reference needs a file the caller may use
Each new reference MUST be a file that this caller holds for this owner, or one the caller can read now in a private item of the same owner. Otherwise the answer is `FileNotFound`, the same whether the file exists or not.

#### Scenario: Upload, create, read
- **WHEN** a caller uploads a file and creates an item that refers to it
- **THEN** the item is saved and the file can be read through it

#### Scenario: Another caller or owner
- **WHEN** a request refers to a file held by another caller, or held for another owner
- **THEN** the answer is `FileNotFound`

### Requirement: The reference matches the stored file
The type and size in a new reference MUST equal those of a hold or readable reference that allows it, and the record type's own `accept` and `maxSize` apply. Otherwise the answer is `InvalidRecord`. A request refused at once leaves the hold as it was.

#### Scenario: Corrected and repeated
- **WHEN** a request with a wrong size is refused and sent again with the right one
- **THEN** it succeeds with the same upload

### Requirement: No new files in public records
A change request that adds a new file reference to a public record SHALL be refused with `ChangeNotAllowed`.

#### Scenario: Image added to an article
- **WHEN** an update of an `at://` item adds a blob
- **THEN** the answer is `ChangeNotAllowed`

### Requirement: A saved change makes its files permanent
When a change is saved, its new files SHALL become permanent in the same transaction, and the caller's hold on them ends.

#### Scenario: Second item without read access
- **WHEN** the caller wants the same file in another item that it cannot read the first one for
- **THEN** it uploads the file again

### Requirement: A waiting suggestion keeps its files
A request held for the owner SHALL keep its new files until it is decided, also past `expiresAt`, and the caller's hold on them passes to the suggestion. At acceptance, the files it keeps count as files the caller may use.

#### Scenario: Accepted after expiry
- **WHEN** a suggestion older than `expiresAt` is accepted
- **THEN** the change is saved with its file

#### Scenario: Refused after expiry
- **WHEN** such a suggestion is refused or out of date, or its item is deleted
- **THEN** its files are removed unless a current item, another waiting suggestion or a hold uses them

### Requirement: Deleting a file is final
A file SHALL be removed when no current item, waiting suggestion or hold uses it. No old version keeps it. An export has the files of current items and waiting suggestions and no held uploads; after a move the caller uploads again.

#### Scenario: Item stops using the file
- **WHEN** the last current item that used a file is changed or deleted, and nothing else uses it
- **THEN** the file is removed
