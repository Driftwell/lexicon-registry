# layer-item-reads Specification

## Purpose

Lets a service or person read the items of an owner that are granted to them, and keep its view of them current without learning about anything else.

## Requirements

### Requirement: Layer methods require service authentication
`getItem`, `listShared`, `requestChange`, `getRequest` and `listGrants` SHALL require AT Protocol service authentication, say so in their descriptions, and name the owner's DID in an `owner` parameter, procedures too.

#### Scenario: Call shape
- **WHEN** a client calls any of the five methods
- **THEN** the owner's DID is in the `owner` query parameter, and the description states that service authentication is needed

### Requirement: getItem returns the current version and the copy mode
`getItem` SHALL take `owner` and an `entity://` or `at://` item address and return `uri`, `cid`, `record` and the copy mode the reader must respect. It returns only the current version. Errors: `ItemNotFound`, `AccountUnavailable`.

#### Scenario: Granted item
- **WHEN** a caller with a grant reads the item
- **THEN** it gets the address, CID, record and copy mode

#### Scenario: No grant
- **WHEN** the item does not exist, belongs to another owner than `owner`, or no grant lets the caller read it
- **THEN** the answer is `ItemNotFound` in each case

#### Scenario: Several grants
- **WHEN** grants with different copy modes cover the item
- **THEN** the answer names the one that lets the reader keep the most: `delivered`, then `cached`, then `live`

### Requirement: listShared lists shared items and changes since a cursor
`listShared` SHALL take `owner`, `cursor` and `limit` (1 to 100, default 50) and return items, a new `cursor` and `more`. A shared item has its address, type and CID. Without a cursor, all items shared now are listed; with one, only what changed since. Error: `AccountUnavailable`.

#### Scenario: Changes only
- **WHEN** a caller passes the cursor of an earlier answer
- **THEN** it gets the items that were added, changed, deleted or no longer shared since then, each once with its latest state

#### Scenario: Unknown cursor
- **WHEN** the server cannot use the cursor, for example after the account moved
- **THEN** it answers as without a cursor and marks the answer `reset`, so the caller drops what is not listed

### Requirement: Removal is told apart without saying more
In `listShared`, a deleted item and an item no longer shared SHALL be different entry types that carry the address only. An item SHALL be reported only to a caller that could read it, and nothing that happens to it after access ended is reported.

#### Scenario: Grant removed
- **WHEN** the owner removes the grant, or it expires
- **THEN** the item is listed as unshared, with its address only

#### Scenario: Deleted item
- **WHEN** the owner deletes an item the caller can read
- **THEN** it is listed as deleted, with its address only

#### Scenario: Deleted after removal
- **WHEN** an item is deleted after the caller lost access
- **THEN** the caller sees only that it is no longer shared
