# move-confirmation Specification

## Purpose

Lets the new layer server of a planned move ask the old one whether the move is still open and the imported export is current, and get a short hold on that answer.

## Requirements

### Requirement: confirmMove is a procedure with a fixed input
`layer.confirmMove` SHALL be a procedure with the parameter `owner` (DID) and the body `moveId`, `manifestCid` and `newService`, all required. `moveId` SHALL be 22 to 128 characters of base64url, made from at least 128 random bits. `newService` SHALL be a DID, `#` and a service ID. A request without this form is refused with `InvalidRequest`.

#### Scenario: Complete request
- **WHEN** a request has a random `moveId` of 22 characters, a CID and a service
- **THEN** it is accepted

#### Scenario: Short move ID
- **WHEN** `moveId` has 21 characters, or `newService` has no `#`
- **THEN** the request is refused

### Requirement: The answer has two forms
A positive answer SHALL be `open: true` with `heldUntil` and `declarationCid`, the version of the declaration that the old server sees now. Every negative answer SHALL be exactly `open: false`, with no reason.

#### Scenario: Positive answer
- **WHEN** an open move is confirmed
- **THEN** `heldUntil` is 5 minutes ahead and `declarationCid` names the current declaration

#### Scenario: Negative answers look alike
- **WHEN** the move is unknown or cancelled, the export is another one, data changed since it, or the move is held for another `newService`
- **THEN** each answer is exactly `open: false`

#### Scenario: Declaration does not name the old server
- **WHEN** the declaration names another server, has no `service`, is missing or is invalid
- **THEN** the answer is `open: false`

### Requirement: Only a complete positive answer allows a planned move
The package SHALL read an answer as positive only if `open` is `true` and `heldUntil` and `declarationCid` are valid. Every error, timeout, unknown or incomplete answer and `open: false` SHALL leave access rights off.

#### Scenario: Incomplete answer
- **WHEN** an answer has `open: true` without `declarationCid`, or `open` is the string `true`
- **THEN** it is read as negative

#### Scenario: Errors
- **WHEN** the answer is `AccountUnavailable`, a rate limit, an authentication error or a server error
- **THEN** it is read as negative

### Requirement: A positive answer holds the move
A positive answer SHALL hold the move for its `newService` until `heldUntil`. Repeating the same call SHALL give a fresh `heldUntil`. Until then another `newService` gets `open: false` and the old server refuses to cancel.

#### Scenario: Repeated call
- **WHEN** the same call is made again two minutes later
- **THEN** it is positive, with `heldUntil` 5 minutes after the second call

#### Scenario: Second new server
- **WHEN** another `newService` asks during a hold
- **THEN** it gets `open: false`, and after the hold it can get a positive answer

### Requirement: The owner's own token authenticates the call
The token SHALL be AT Protocol service authentication signed by the owner's account: `iss` equals `owner`, `aud` is the old server's DID and service ID, `lxm` is this method. An expired token and a reused `jti` are refused. The refusal SHALL come before any account data is read.

#### Scenario: Valid token
- **WHEN** the token is signed by the owner for this server and method
- **THEN** it is accepted

#### Scenario: Wrong token
- **WHEN** the issuer is the new server or another account, `aud` or `lxm` differ, the token is expired, or its `jti` was used
- **THEN** it is refused, whatever `moveId` the body holds

### Requirement: Errors of the call
The method SHALL declare `AccountUnavailable`, for an old server that cannot check now. Failed authentication and too many calls SHALL give the normal XRPC errors.

#### Scenario: PDS down
- **WHEN** the owner's PDS cannot be reached for the declaration
- **THEN** the answer is `AccountUnavailable` and no hold is made

### Requirement: The rules state the OAuth scope and logging
The rules SHALL name the scope `rpc:<namespace>.layer.confirmMove?aud=*`, say to ask for it only when the owner starts a move, and say never to log the `moveId`.

#### Scenario: Read the scope
- **WHEN** a person reads the move protocol
- **THEN** they find the exact scope string, which the package also exports
