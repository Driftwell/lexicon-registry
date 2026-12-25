# layer-history Specification

## Purpose

Keeps who changed what and what still waits for the owner, as records that can be exported, without keeping deleted items or old versions.

## Requirements

### Requirement: A history record holds no content
`layer.change` SHALL record the item, author, operation, `requestId` and time, and by operation the earlier and new CID (`create` none earlier, `delete` none new, `share` neither), the names of the changed top-level fields, for `share` the grant's address and the proposed grant (audience, access, copy mode, expiry), and the author's signature if there is one. It MUST NOT hold a patch, record, field value or message.

#### Scenario: Content in history
- **WHEN** a change record holds a `patch`, `record` or `message`
- **THEN** the package's history check refuses it

#### Scenario: Signed fields stay
- **WHEN** an accepted request was signed
- **THEN** the history record holds every value that the signed summary names, or it can be read from the item address

### Requirement: A pending suggestion holds the full request
`layer.suggestion` SHALL hold a waiting `create`, `update`, `delete` or `share` with its requester, `requestId`, operation and time, and the patch (as text), record, message, proposed grant, CIDs and signature that the request has.

#### Scenario: Write and read back
- **WHEN** a pending `update` and a pending `share` are written, read back and hashed
- **THEN** each has the same CID as before

### Requirement: A decided suggestion keeps only the outcome
When a suggestion is accepted, rejected or out of date, or its item is deleted, it SHALL be replaced by the outcome form: requester, `requestId`, operation, item or collection, base and resulting CID, state, time, and for `share` the proposed grant, also after a refusal. An outcome with a patch, record or message MUST be invalid, and so is an unknown form.

#### Scenario: Content in an outcome
- **WHEN** an outcome holds a `patch`, `record` or `message`
- **THEN** the package's suggestion check refuses it

#### Scenario: Refused share
- **WHEN** a `share` was rejected
- **THEN** its outcome still has the audience, copy mode and expiry

### Requirement: A draft link holds no content
`layer.publication` SHALL link a private draft's `entity://` address to the `strongRef` of the published record, and hold nothing of either.

#### Scenario: Link with content
- **WHEN** a link holds a field with content, or its draft is not an `entity://` address
- **THEN** the package's publication check refuses it

### Requirement: The limits of history are stated
The description of `layer.change` SHALL say that history shows who changed which fields and when but not the values, cannot rebuild an old version, and that for a very small item a reader could confirm a guess of its content from the CID.

#### Scenario: Reader of the Lexicon
- **WHEN** someone reads the description
- **THEN** they find these three limits
