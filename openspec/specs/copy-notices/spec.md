# copy-notices Specification

## Purpose

Notices tell a recipient's layer that an item was shared, updated, deleted or no longer shared, without carrying any content.

## Requirements

### Requirement: notify carries no content
`layer.notify` SHALL be a procedure whose `owner` is the recipient, with the required input `event` (known values `shared`, `updated`, `deleted`, `unshared`), `uri` (an `entity://` address), `collection` (its type) and `noticeId` (same form as a `requestId`). Its description SHALL say that it MUST NOT carry content.

#### Scenario: Complete notice
- **WHEN** a notice has the four fields in their form
- **THEN** it is accepted

#### Scenario: Bad form
- **WHEN** a field is missing, `noticeId` has 129 characters, the type differs from the address, or there is any other field
- **THEN** it is refused with `InvalidRequest`

### Requirement: The sender's account signs the call
The call SHALL use a service token of the sender's account, obtained from the sender's PDS with the sender's sign-in. `iss` MUST equal the owner in `uri`, `aud` MUST be the recipient's layer service and `lxm` this method. Expired and reused tokens MUST be refused.

#### Scenario: Another issuer
- **WHEN** `iss` is not the owner in the address, for example the sender's layer server
- **THEN** the call is refused

### Requirement: The sender checks the declaration before each try
The sender's server SHALL read the recipient's declaration before every try. Without a declaration or without `service` it SHALL send nothing and stop retrying, so the owner can send a link. It MAY retry other failures for up to 3 days with the same `noticeId`.

#### Scenario: Recipient without a layer
- **WHEN** there is no declaration, or it has no `service`
- **THEN** no notice is sent and retries end

#### Scenario: Invalid declaration
- **WHEN** the declaration is invalid
- **THEN** no server is contacted

### Requirement: Repeats are ignored
A receiver SHALL answer a repeat of a `noticeId` from the same sender to the same owner with success and do nothing more. It SHALL remember IDs longer than the 3 days of retries.

#### Scenario: Repeated notice
- **WHEN** the same notice arrives twice with fresh tokens
- **THEN** both calls succeed and one notice exists
