# inbox-access Specification

## Purpose

Says who may call the owner-only inbox methods of a layer server and how far the owner's approval reaches.

## Requirements

### Requirement: Only an approved app may call
An inbox method SHALL be open only to an app that the owner approved on `/connect` for the permission of that method, proving its identity with a service token of its own for that method. Every other call, also with no or a bad token, by the owner's or another account, or with only a grant, MUST get the same error, `Forbidden`.

#### Scenario: Grant on messages only
- **WHEN** an app with a write grant on messages and no inbox permission calls any inbox method
- **THEN** it gets `Forbidden`

#### Scenario: Another account
- **WHEN** another account calls, or a caller has no token
- **THEN** it gets `Forbidden`

#### Scenario: Imported approval
- **WHEN** the caller's permission from an import waits for the owner's confirmation
- **THEN** it gets `AccountUnavailable`

### Requirement: Each permission opens its own methods
`inboxRead` SHALL open `listNotices`, `listReceivedCopies`, `getReceivedCopy`, `listSenders` and `getSenderRule`; `inboxManage` SHALL open `setSender` and `setSenderRule`; `inboxDelete` SHALL open `deleteReceivedCopy`. No permission includes another.

#### Scenario: Reading only
- **WHEN** an app with only `inboxRead` calls `deleteReceivedCopy` or `setSender`
- **THEN** it gets `Forbidden` and nothing changes

### Requirement: An approval covers the approved record types
Notices and copies SHALL be limited to the types for which the caller has an active grant with `collections`. Others MUST NOT be listed, read or deleted.

#### Scenario: Mail app and tasks
- **WHEN** an app approved for messages lists copies and notices, and one of each is of a task
- **THEN** only those of messages are returned

#### Scenario: Read a copy outside the types
- **WHEN** it reads the address of the task copy
- **THEN** it gets `CopyNotFound`

#### Scenario: Delete a copy outside the types
- **WHEN** an app with `inboxDelete` deletes the task copy
- **THEN** it gets `Forbidden` and the copy stays

### Requirement: The inbox records are the layer's own
`receivedCopy`, `deletedMarker`, `notice`, `senderDecision` and `senderRule` SHALL be protected types that no grant, connect request or change request may name.

#### Scenario: Grant on received copies
- **WHEN** a grant, connect request or change request names one of them
- **THEN** it is refused

### Requirement: No inbox changes during a confirmed move
While a confirmed move stops changes, `setSender`, `setSenderRule` and `deleteReceivedCopy` SHALL answer `AccountUnavailable`.

#### Scenario: Delete during a move
- **WHEN** an approved app deletes a copy after the old server confirmed a move
- **THEN** it gets `AccountUnavailable` and the copy stays
