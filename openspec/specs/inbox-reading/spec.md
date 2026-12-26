# inbox-reading Specification

## Purpose

Lets an approved app list what arrived in the owner's inbox and requests list, and read stored signed copies that can be checked offline.

## Requirements

### Requirement: Lists are paged and filtered
`listNotices` and `listReceivedCopies` SHALL take `owner`, `limit` (1 to 100, 50 when missing), `cursor` and an optional `collection`, and return newest first, with a `cursor` while more remain.

#### Scenario: Two pages
- **WHEN** there are more entries than `limit`
- **THEN** a `cursor` gives the rest, and the last page has none

#### Scenario: Limit too high
- **WHEN** `limit` is 101
- **THEN** the call is refused as `InvalidRequest`

### Requirement: listNotices gives one folder
`listNotices` SHALL take `folder`, `inbox` (when missing) or `requests`, and give for each notice the sender, event, address, type, notice ID, time and folder, with no content. Its description SHALL say who is a known sender and that the layer decides.

#### Scenario: Stranger
- **WHEN** a stranger's notice arrived and the app lists `requests`
- **THEN** it is there, and not in `inbox`

### Requirement: listReceivedCopies gives references
Each entry SHALL give the copy's address, the sender, the item's address, type and CID, and the time of receipt, with no content.

#### Scenario: Stored message
- **WHEN** a copy of a message is stored
- **THEN** its entry has these six values and no subject or text

### Requirement: getReceivedCopy gives the whole bundle
`getReceivedCopy` SHALL take `owner` and the address of a stored copy and return the address and its copy bundle. With no copy there it SHALL answer `CopyNotFound`. An address that is not a received copy of this owner is `InvalidRequest`.

#### Scenario: Verifies offline
- **WHEN** the app reads a copy and checks the bundle without network access
- **THEN** it verifies

#### Scenario: Another owner's address
- **WHEN** the address names another owner than `owner`
- **THEN** the call is refused as `InvalidRequest`
