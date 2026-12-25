# editor-registry-queries Specification

## Purpose

Defines the public queries by which apps find editors in a registry, what a registry answers about each editor, and what callers must check for themselves.

## Requirements

### Requirement: Three public queries
The group `registry` SHALL have the queries `searchEditors`, `getEditors` and `listEditorVersions`. They only read, and their descriptions SHALL say that they are public and need no authentication.

#### Scenario: Typed call
- **WHEN** a client calls each of the three with the generated types against a server that uses them
- **THEN** each call completes and the response passes validation

### Requirement: Search parameters
`searchEditors` SHALL take optional `collection` and `bodyFormat` (exact type names), optional text `q`, `limit` (1 to 100, default 25) and `cursor`, and return `editors` and an optional `cursor`.

#### Scenario: No filter
- **WHEN** a request has no parameter
- **THEN** it is valid, `limit` is 25, and the description says that the newest editors are listed first

#### Scenario: Wrong limit
- **WHEN** `limit` is 0 or 101
- **THEN** validation fails

### Requirement: Search lists only active editors
The description of `searchEditors` SHALL state that every result has the status `active`.

#### Scenario: Hidden editor
- **WHEN** a registry has an active and a hidden editor that both match
- **THEN** a conforming response holds only the active one

### Requirement: Get editors by address
`getEditors` SHALL take `uris`, 1 to 50 `at://` addresses, and return one result for each in the same order, including those it has not found.

#### Scenario: Unknown address
- **WHEN** the second of three addresses is unknown to the registry
- **THEN** the second result has that address and the status `not-found`

#### Scenario: Too many
- **WHEN** a request has 51 addresses, or none
- **THEN** validation fails

### Requirement: Every result has an address and a status
An editor result SHALL require `uri` and `status`, with the known values `active`, `invalid`, `unavailable` (the account is not active), `deleted`, `hidden` and `not-found`.

#### Scenario: Status only
- **WHEN** a result has only `uri` and the status `deleted`
- **THEN** it is valid

### Requirement: The active part
The `active` part SHALL be its own object. It requires the record CID, publisher DID, name, version, collections, bundle (CID, MIME type, size), bundle check result (`pending`, `ok`, `mismatch`, `missing`), time first seen and time updated. It allows the verified handle, `bodyFormats`, description and homepage.

#### Scenario: Complete active result
- **WHEN** an `active` result has all of these
- **THEN** it is valid

#### Scenario: Missing bundle
- **WHEN** an `active` object has no bundle
- **THEN** validation fails

### Requirement: Only active results carry record text
A result SHALL carry the `active` part if and only if its status is `active`, and another status MUST NOT carry any of the fields of that part. The types package SHALL give a rule function that checks this.

#### Scenario: Hidden result with a name
- **WHEN** a `hidden` result has a `name`, or an `active` part
- **THEN** the rule refuses it

#### Scenario: Active without content
- **WHEN** an `active` result has no `active` part
- **THEN** the rule refuses it

### Requirement: Public reason
A result that is not `active` MAY have a `reason`. For `hidden` its known values SHALL be `malware-or-phishing`, `impersonation`, `spam`, `illegal-content` and `code-mismatch`. An `active` result MUST NOT have one.

#### Scenario: Hidden with a reason
- **WHEN** a `hidden` result has the reason `spam`
- **THEN** it is valid

#### Scenario: Reason on an active result
- **WHEN** an `active` result has a `reason`
- **THEN** the rule refuses it

### Requirement: Version history
`listEditorVersions` SHALL take `uri`, `limit` (1 to 100, default 25) and `cursor`, and return the versions the registry has seen, newest first. Its description SHALL state that the history starts when this registry first saw the editor.

#### Scenario: One page
- **WHEN** a client asks for one version of an editor with two
- **THEN** it gets the newer one and a `cursor` that leads to the older one

### Requirement: Content of a version
Each version SHALL have the record CID, version text, bundle CID and size, collections, time seen, and two marks against the version seen before it: the bundle changed but the version text did not; the collections changed. Both are false for the first one seen.

#### Scenario: Silent bundle change
- **WHEN** the bundle CID changed and the version text did not
- **THEN** the first mark of the newer version is true

### Requirement: History only of active editors
`listEditorVersions` SHALL answer with the error `EditorNotAvailable` when the editor is not `active`, so that no record text of another status is given out.

#### Scenario: Hidden editor
- **WHEN** the history of a hidden editor is asked for
- **THEN** the response is the error `EditorNotAvailable`

### Requirement: Duties of callers are stated
The Lexicon descriptions and `docs/registry-queries.md` SHALL state that `active` means valid and not hidden, not reviewed, and that apps SHOULD say so; and that the caller MUST check the bundle hash itself and SHOULD read the record from the publisher's PDS before the first use.

#### Scenario: Reading the schema
- **WHEN** a developer reads only the Lexicons
- **THEN** they find these rules

### Requirement: Updates are noticed by bundle CID
The descriptions and the document SHALL state that a new version replaces the record at the same address, that the PDS may then delete the old bundle, so an app keeps its own copy of the approved bundle, and that apps compare bundle CIDs, not version texts.

#### Scenario: Reading the document
- **WHEN** a developer reads how to notice an update
- **THEN** they are told to compare bundle CIDs

### Requirement: Shared test cases
`packages/lexicons/vectors/registry-editors/` SHALL hold example requests and responses, each marked valid or invalid and, if invalid, whether the schema or the rule function refuses it.

#### Scenario: Another implementation
- **WHEN** the cases are run through the generated validators and the rule function
- **THEN** every case has the marked outcome
