# change-requests Specification

## Purpose

Lets others ask an owner's layer to create, change, delete or share an item, safely against stale versions and repeated sends, and learn what became of the request.

## Requirements

### Requirement: A change request has the fields of its operation
`requestChange` SHALL take `requestId`, `operation`, optional `message` and `sig`, and: for `update` `item`, `baseCid`, `patch`; for `delete` `item`, `baseCid`; for `create` `collection`, `record`; for `share` `item`, `grant`. `resultCid` is allowed for `create` and `update`. Any other field or a missing one is refused with `InvalidRequest`. The description says that a delete is final.

#### Scenario: Spec example
- **WHEN** the spec's change request is sent with its patch as text
- **THEN** it is valid

#### Scenario: Wrong fields
- **WHEN** a `delete` carries a `patch`, or an `update` has no `baseCid`
- **THEN** the package's request check refuses it

### Requirement: The patch is text
`patch` SHALL be a string holding RFC 6902 JSON text of at most 1 MiB. The package SHALL write, read and apply it. Reading refuses text that is not a patch or has duplicate keys.

#### Scenario: Plain value
- **WHEN** a patch replaces a field with the string `done`
- **THEN** it can be written as text, sent, read and applied

#### Scenario: Bad patch
- **WHEN** a patch cannot be read or applied
- **THEN** the request is refused with `InvalidRequest`

### Requirement: Field limits apply to patches
The package SHALL tell whether a patch stays inside a grant's `fields`: every changed path, and both paths of `move` and `copy`, MUST be covered by one of the pointers.

#### Scenario: Uncovered source
- **WHEN** a `move` takes a field that is not covered into one that is
- **THEN** the patch is not allowed

#### Scenario: Array shift
- **WHEN** a patch adds or removes an array entry and only that entry's pointer is covered
- **THEN** the patch is not allowed, because other entries change position

### Requirement: The answer gives status and address
`requestChange` SHALL answer `status` (`accepted` or `pending`), the item address and, when a version results, its CID. An accepted `create` MUST give the new address. A pending `create` has none yet.

#### Scenario: Accepted create
- **WHEN** a `create` is saved at once
- **THEN** the answer has the new address and CID

#### Scenario: Pending update
- **WHEN** an `update` waits for the owner
- **THEN** the answer is `pending` with the item address and no CID

### Requirement: A share proposes read access only
The grant of a `share` SHALL have one `audience`, `access` `read`, and optionally `copy` and `expiresAt`. It is allowed only on an item covered by a `write` grant the caller holds, whatever operations that grant lists, and waits for the owner unless such a grant lists `share`.

#### Scenario: Asking for more
- **WHEN** a proposed grant asks for `write`, names several people, or carries `items`, `operations` or `fields`
- **THEN** it is refused

#### Scenario: Confirmation
- **WHEN** the caller's write grant for the item does not list `share`
- **THEN** the request is `pending`

### Requirement: Errors are named and do not reveal items
The methods SHALL declare only the errors they can return. `requestChange`: `ItemNotFound` (also without any grant), `ChangeNotAllowed`, `StaleBase`, `InvalidRecord`, `FileNotFound`, `AccountUnavailable`, `RequestIdReused`. `AccountUnavailable` covers an absent account, an unreachable PDS for a public record, and imported access awaiting confirmation.

#### Scenario: Readable but not allowed
- **WHEN** the caller can read the item but no single grant allows the operation and every field
- **THEN** the answer is `ChangeNotAllowed`

#### Scenario: Protected type
- **WHEN** a request names a type of the layer itself
- **THEN** it is refused with `ItemNotFound` or `ChangeNotAllowed`, and nothing is saved

### Requirement: StaleBase gives the current CID
A `StaleBase` answer SHALL have status 400 with `error`, `message` and `currentCid`. The package SHALL offer a way to read `currentCid`; a caller that does not receive it reads the item with `getItem`.

#### Scenario: Stale update
- **WHEN** `baseCid` is not the current CID
- **THEN** the caller can read the current CID from the error

### Requirement: A requestId is used once
`requestId` SHALL be 1 to 128 characters of `A-Z a-z 0-9 . _ ~ : -`, unique per caller and owner. A repeat with the same content gets the first answer; with other content, `RequestIdReused`. Content is the operation, item or collection, `baseCid` and resulting CID; for `share` the item, audience, copy mode and expiry. A request refused at once does not use up its ID.

#### Scenario: Repeat of a held request
- **WHEN** a request that was held is sent again, after it was accepted
- **THEN** the answer is `pending` as the first time, and `getRequest` gives the current state

#### Scenario: Corrected after StaleBase
- **WHEN** a request was refused with `StaleBase` and is sent again with the right `baseCid`
- **THEN** it is handled as new

#### Scenario: Repeat of an accepted share
- **WHEN** an accepted `share` is sent again
- **THEN** the answer is `accepted` with the item address, and may leave out `cid`

#### Scenario: Update that cannot be recomputed
- **WHEN** an `update` whose base version is gone is repeated with the same item and `baseCid`, without `resultCid`
- **THEN** the first answer is returned

### Requirement: A held request keeps its resulting CID
A layer MUST keep the computed `resultCid` in the suggestion of a held `create` or `update`, also when the request had none, and after the outcome.

#### Scenario: Rejected or stale request sent without resultCid
- **WHEN** a held `create` or `update` that had no `resultCid` was rejected or is stale, and is sent again unchanged
- **THEN** it counts as the same content and gets the first answer

### Requirement: getRequest gives status without content
`getRequest` SHALL take `owner` and `requestId` and return `status` (`accepted`, `pending`, `rejected`, `stale`) and, where known, the item address, CID and a reason token. It MUST NOT return the content of the request. Errors: `ItemNotFound` for no such request of this caller, `AccountUnavailable`.

#### Scenario: Accepted create
- **WHEN** a held `create` was accepted
- **THEN** the answer has the new address and CID

#### Scenario: Another caller's ID
- **WHEN** a caller asks for a `requestId` that only another caller used
- **THEN** the answer is `ItemNotFound`
