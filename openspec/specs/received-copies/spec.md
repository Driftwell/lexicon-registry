# received-copies Specification

## Purpose

Defines the signed copies that a recipient's layer stores, how they are addressed and how deleting one stays final.

## Requirements

### Requirement: One stored copy per version
The layer SHALL keep each received version of an item as one private `receivedCopy` record holding its copy bundle, at `entity://<owner>/<namespace>.layer.receivedCopy/<key>`, and only after the copy verifies for this owner, sender and item. An app can delete one but never change one.

#### Scenario: Repeated version
- **WHEN** a version that is already stored arrives again
- **THEN** no second record is made

#### Scenario: Two versions
- **WHEN** the sender updates an item
- **THEN** each version has its own address

### Requirement: Deletion is final
`deleteReceivedCopy` SHALL remove the one copy at the address for good, keeping no content of it. There is no trash and no undo, and its description SHALL say so and that the sender's original and other people's copies are not affected. Deleting again, or an address with no copy, succeeds and changes nothing.

#### Scenario: Delete twice
- **WHEN** a copy is deleted and deleted again
- **THEN** both calls succeed

#### Scenario: One of two versions
- **WHEN** one version is deleted
- **THEN** the other stays

### Requirement: A deleted copy does not come back
Deleting SHALL leave a `deletedMarker` with only the sender's item address, the CID and the time. A repeated notice or a `listShared` check MUST NOT bring that version back. A new version has another CID and MAY arrive.

#### Scenario: Repeated notice
- **WHEN** the notice of a deleted copy is sent again
- **THEN** nothing is fetched or stored, and nothing left contains its text

#### Scenario: New version
- **WHEN** the sender updates the item
- **THEN** the new version is stored

### Requirement: Notices and markers hold no content
The package SHALL refuse a `notice` or `deletedMarker` record with any field beyond those defined for it.

#### Scenario: Subject in a marker
- **WHEN** a marker has a `subject` or `text` field
- **THEN** the check refuses it

### Requirement: Inbox records are exported
The five inbox records SHALL be private items, so that every export and move carries them.

#### Scenario: Moved account
- **WHEN** the records are listed as record types of the layer
- **THEN** each is a record with a key, kept in private storage

### Requirement: Vectors cover the inbox rules
The package SHALL ship vectors in `vectors/inbox/` for permissions, approved types, placement, requests visibility, copy addresses and the inbox records, each with its expected result.

#### Scenario: Run the vectors
- **WHEN** the check runs every vector
- **THEN** each gives its expected result
