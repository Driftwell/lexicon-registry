# mail-records Specification

## Purpose

The private records of mail, with fixed fields and limits, so that one mail app can take over from another.

## Requirements

### Requirement: A message has fixed fields and limits
`message` SHALL require `to` (0 to 50 DIDs), `text` (at most 100,000 bytes) and `createdAt`, and MAY have `cc` (as `to`), `subject` (at most 300 graphemes and 3,000 bytes) and `reply` with `root` and `parent`, each an `entity://` `layer.defs#itemRef`. `to` and `cc` together SHALL be at most 50. It SHALL have no attachments.

#### Scenario: Bcc only
- **WHEN** `to` is empty and there is no `cc`
- **THEN** the message is valid

#### Scenario: Limits
- **WHEN** a limit is just reached, and then just passed
- **THEN** the first is valid and the second invalid

#### Scenario: Handle as recipient
- **WHEN** `to` holds a handle
- **THEN** the message is invalid

### Requirement: A message gives no hint of Bcc
`message` MUST NOT have a Bcc field or anything that hints at one, such as a recipient count, and its description SHALL say so. The writer's check SHALL refuse any field that is not listed.

#### Scenario: Unknown bcc field
- **WHEN** a message has a `bcc` field
- **THEN** the rule function flags it

### Requirement: A sent message is final
`docs/mail-records.md` SHALL say that a mail app never edits a sent message, a correction being a new message, and that later versions of the type only add optional fields.

#### Scenario: Correction
- **WHEN** a sender wants to correct a message
- **THEN** the rules call for a new message

### Requirement: The send record lists every recipient
`mail.sent` SHALL require `messageCid`, `requestId`, `recipients` (1 to 50, each with `did`, `role` of `to`, `cc` or `bcc`, `requestId` and `state`), `createdAt` and `updatedAt`, and MAY have `messageUri`. It is written before the message exists. Its description SHALL say that it names Bcc recipients and is never shared.

#### Scenario: Before and after creation
- **WHEN** a send record has no `messageUri`, or has the message's address
- **THEN** both are valid

#### Scenario: Recipient total
- **WHEN** it has 50 recipients, and then 51
- **THEN** the first is valid and the second invalid

### Requirement: The newest message state counts
`mail.state` SHALL require `message` (`layer.defs#itemRef`), `read`, `archived` and `updatedAt`. Of several records for one message, the newest `updatedAt` SHALL count.

#### Scenario: Two records
- **WHEN** two records name one message
- **THEN** the one with the later time is used

### Requirement: Send records and states are never shared
`mail.sent` and `mail.state` SHALL be normal types that the owner can approve on `/connect`, so that another mail app can take over. A share request for one SHALL be refused with `ChangeNotAllowed`. A grant on messages does not cover them.

#### Scenario: Share of a send record
- **WHEN** a service with a write grant asks to share a `mail.sent` item
- **THEN** the request is refused

#### Scenario: Connect
- **WHEN** a connect request names `mail.sent` or `mail.state`
- **THEN** it is accepted as for any normal type
