# connect-response Specification

## Purpose

Brings the person back to the service after the owner decided, without putting access or secrets in the address bar.

## Requirements

### Requirement: The response carries only the outcome
The layer SHALL return to `returnUri` adding `state`, `iss` (the layer's DID) and `result`, which is `approved` (all or part) or `refused`. It MUST NOT add grants, tokens or item addresses. The service SHALL accept it only with its own `state` and the expected layer.

#### Scenario: Return address with a query
- **WHEN** `returnUri` already has a query
- **THEN** it is kept and the three parameters are added

#### Scenario: Forged return
- **WHEN** the `state` or `iss` differs from what the service expects
- **THEN** the response is not accepted

### Requirement: The owner can approve, narrow or refuse
The service SHALL learn what it received by calling `listGrants`, which shows its grants and owner-only permissions, and not from `result`. A request replaces nothing by itself.

#### Scenario: Narrowed
- **WHEN** the owner approves `inboxRead` and refuses `inboxDelete`
- **THEN** the response is `approved` and `listGrants` shows `inboxRead` only

#### Scenario: Refused
- **WHEN** the owner refuses everything
- **THEN** the response is `refused` and nothing is granted

#### Scenario: Expired
- **WHEN** the request expired before the layer checked it
- **THEN** nothing is granted and the service gets no more than `refused`

### Requirement: Asking again is described
The format document SHALL say that a service asks for one more type with a new request naming only that, that after being disconnected it has nothing in `listGrants`, and that after an import its access waits for the owner: it sees nothing and may send a new request.

#### Scenario: One more type
- **WHEN** a connected service sends a request for another type and it is approved
- **THEN** it has the earlier access and the new one
