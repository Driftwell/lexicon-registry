# service-listing Specification

## Purpose

Lets an operator list a whole service by a public record in their own account, and says what proof an app needs before it shows the listing.

## Requirements

### Requirement: The service record
`registry.service` SHALL be a record with a `tid` key. It SHALL require `app` (`at-uri`), `kind`, `url` (`uri`) and `createdAt`, and allow `service`. `kind` SHALL have the known values `blog`, `vouch`, `mail` and `layer`, and readers MUST accept others. Its description SHALL say that it is the operator's claim, to be shown only after a proof.

#### Scenario: Example record
- **WHEN** the task's example, with a real DID, is checked
- **THEN** the schema and the rules accept it

#### Scenario: Missing field
- **WHEN** `app`, `kind` or `url` is missing
- **THEN** the schema refuses the record

#### Scenario: Unknown kind
- **WHEN** `kind` is a value that is not listed and there is no `service`
- **THEN** the record is accepted

### Requirement: The app is described by a community record
`app` SHALL name a `community.lexicon.app.profile` or `community.lexicon.app.entry` record of the account that holds the service record, without a CID. Name, description, links and status stay there. Both Lexicons, and the definitions they use, SHALL be locked third-party Lexicons. The package SHALL give a rule function that refuses any other `app`.

#### Scenario: Profile with details
- **WHEN** a profile record has a name, description, status and links for website, privacy policy and terms
- **THEN** its validator accepts it

#### Scenario: Another account
- **WHEN** `app` is in another account
- **THEN** the rule refuses the record

#### Scenario: Another type
- **WHEN** `app` names a record of another type
- **THEN** the rule refuses the record

### Requirement: The website is https
The rule function SHALL refuse a `url` that is not an absolute `https:` URL.

#### Scenario: Plain http
- **WHEN** `url` starts with `http:`
- **THEN** the rule refuses the record

### Requirement: A service address for layers only
`service` SHALL be present if and only if `kind` is `layer`. Its format SHALL be that of `service` in the layer declaration, checked by one shared rule.

#### Scenario: Layer without a service
- **WHEN** a `layer` record has no `service`
- **THEN** the rule refuses it

#### Scenario: Blog with a service
- **WHEN** a `blog` record has a `service`
- **THEN** the rule refuses it

#### Scenario: Wrong format
- **WHEN** a `layer` record has a `service` without a service ID
- **THEN** the rule refuses it

### Requirement: Proof of the website
`docs/service-listing.md` SHALL state that apps MUST check one proof before showing a record. `<host>` is the exact host of `url`; no parent domain or subdomain counts. Proofs: the account's handle is `<host>`, verified in both directions; or `https://<host>/.well-known/<type name of the record>` lists the record's address, one per line. For both, `https://<host>/` must answer without redirecting to another host.

#### Scenario: Reading the proof rules
- **WHEN** a developer reads the document
- **THEN** they find both proofs, the host rule and the redirect rule

### Requirement: Proof of a layer service
The document SHALL state that for `layer`, a `did:web` in `service` must use `<host>` or a subdomain of it, any other DID must be the account's own, and the DID document must contain the named service entry.

#### Scenario: Someone else's layer
- **WHEN** a developer reads the rules for a `did:web` of an unrelated host
- **THEN** they learn that the listing is not proven

### Requirement: Shared test cases for records
`packages/lexicons/vectors/registry-services/` SHALL hold accepted and refused service records and app records, each refused one marked as refused by the schema or by the rule.

#### Scenario: Another implementation
- **WHEN** the cases are run through the generated validators and the rules
- **THEN** every case has the marked outcome
