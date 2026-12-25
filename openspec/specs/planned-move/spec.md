# planned-move Specification

## Purpose

Moves an account's private data between layer servers so that only one server accepts changes and access rights turn on only for a move that the old server confirmed.

## Requirements

### Requirement: The old server is found through the declaration
The new server SHALL find the old one only through the owner's current declaration and the DID document it names, never through an address in the export. It SHALL use HTTPS, refuse private network addresses and follow no redirect.

#### Scenario: Address in the export
- **WHEN** an export holds an address of a server and the declaration names another
- **THEN** only the declaration's server is asked

#### Scenario: Endpoint without HTTPS
- **WHEN** the DID document gives an `http:` endpoint
- **THEN** no call is made

### Requirement: Without a declared layer the import is a recovery
When there is no declaration, or it has no `service`, the new server SHALL make no call, keep access rights off until the owner confirms them, then add its `service` and key and keep the old keys listed.

#### Scenario: Owner has left
- **WHEN** an export is imported and the declaration has no `service`
- **THEN** no call is made, access is off, and the written declaration keeps the old keys

#### Scenario: Invalid declaration
- **WHEN** the declaration has a `service` that is not valid
- **THEN** no call is made and nothing is written

### Requirement: The new server writes against the confirmed declaration
After a positive answer the new server SHALL store it, then write the declaration with `swapRecord` set to `declarationCid` before `heldUntil`; after that time it asks again. When it does not know whether a write worked, it SHALL read the declaration before anything else. It accepts changes only once it knows that the declaration names it.

#### Scenario: Unknown result
- **WHEN** the answer of a write is lost and the declaration names the new server
- **THEN** the move has happened and confirmed access rights are on

#### Scenario: Hold ran out
- **WHEN** `heldUntil` has passed before the write
- **THEN** the new server asks again before writing

### Requirement: A mark in the manifest wins
Access rights that the manifest marks as waiting for the owner's confirmation SHALL stay off, also after a positive answer.

#### Scenario: Marked grant
- **WHEN** a move is confirmed and written and the manifest marks a grant as waiting
- **THEN** that grant stays off

### Requirement: The old server accepts no changes after confirming
Once it has given a positive answer, the old server SHALL accept no changes until the move is cancelled by a successful declaration write. If the declaration names the new server, the move has happened and it stops serving. Time alone, also after `heldUntil`, SHALL NOT lift this.

#### Scenario: Change after a hold ran out
- **WHEN** a change is asked for after `heldUntil` and the move is not cancelled
- **THEN** the old server refuses it

### Requirement: Cancelling a confirmed move writes the declaration
After a positive answer the old server SHALL cancel only after `heldUntil`, by writing its own declaration with `swapRecord` and a later `updatedAt`. If the write fails it reads the declaration again. While this is unsettled it accepts no changes and answers `open: false`.

#### Scenario: Cancel during a hold
- **WHEN** the owner cancels before `heldUntil`
- **THEN** the old server refuses

#### Scenario: Late write after a cancel
- **WHEN** the new server's write arrives after `heldUntil` and after the cancel
- **THEN** it fails, access stays off there and the old server accepts changes

#### Scenario: Late write before the cancel
- **WHEN** the new server's write succeeds first
- **THEN** the cancel write fails, and the old server reads that the move has happened

#### Scenario: No positive answer yet
- **WHEN** a move is cancelled that was never confirmed
- **THEN** it is cancelled without a declaration write

### Requirement: Leaving and finishing
An owner who wants to delete their data and leave during an open move SHALL cancel the move first. After a finished move the old server deletes its data without changing the declaration.

#### Scenario: Data deleted after a move
- **WHEN** the old server deletes the data of a finished move
- **THEN** the declaration still names the new server

### Requirement: The protocol survives crashes
Both servers SHALL store each step before acting on it, so that after a crash at any step the two never both accept changes, and a cancelled move never turns access on.

#### Scenario: Crash after each step
- **WHEN** either server of the mock crashes after any step and continues from what it stored
- **THEN** both rules hold
