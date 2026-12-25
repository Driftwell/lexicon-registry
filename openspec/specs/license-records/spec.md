# license-records Specification

## Purpose

Lets a public record say how one exact version of it may be reused, and lets a republished copy point back to its original.

## Requirements

### Requirement: License statement record
`org.example.license.statement` SHALL be a record keyed by `tid` that requires `subject` (a strong reference), `license` and `createdAt`, and allows `attribution`. Its description SHALL state that it counts only if it is in the same account as the subject, and that each new version needs its own statement.

#### Scenario: Spec example
- **WHEN** the license statement example of the spec, with a full CID, is validated
- **THEN** it passes

#### Scenario: Subject without a CID
- **WHEN** `subject` has no `cid`
- **THEN** validation fails

### Requirement: License copy record
`org.example.license.copy` SHALL be a record keyed by `tid` that requires `original` and `copy` (strong references), `author` (a DID), `license`, `modified` (boolean) and `createdAt`.

#### Scenario: Author given as a handle
- **WHEN** `author` is a handle
- **THEN** validation fails

### Requirement: License values
`license` SHALL be a length-limited string with common values in `knownValues`. The license rule SHALL accept the SPDX license identifiers, deprecated ones included, and `LicenseRef-AllRightsReserved`, matched case-sensitively, and nothing else.

#### Scenario: Known values
- **WHEN** the rule gets `CC-BY-4.0` or `LicenseRef-AllRightsReserved`
- **THEN** it accepts it

#### Scenario: Anything else
- **WHEN** the rule gets `cc-by-4.0`, `MIT OR Apache-2.0`, `LicenseRef-Other` or an empty string
- **THEN** it rejects it

### Requirement: A statement counts only in the subject's account
The statement rule SHALL count a license statement only if the account of its own `at://` address is the account of `subject.uri`, both named by DID.

#### Scenario: Same account
- **WHEN** both addresses have the same DID
- **THEN** the statement counts

#### Scenario: Other account or handle
- **WHEN** the DIDs differ, or either address names its account by handle or is not an `at://` address
- **THEN** the statement does not count

### Requirement: Statements and tags apply to one version
The version rule SHALL report that a license statement or origin tag applies to a shown record only if both the URI and the CID of its `subject` equal those of the version shown.

#### Scenario: Matching version
- **WHEN** URI and CID are equal
- **THEN** it applies

#### Scenario: Edited record
- **WHEN** the shown CID differs from `subject.cid`
- **THEN** it does not apply

### Requirement: Article comparison for `modified`
The comparison rule SHALL report two articles as modified when, and only when, the title, the description, the Markdown text or the image hashes differ. Image hashes are the cover image and the body image blobs that the text shows. A missing description equals an empty one.

#### Scenario: Republished copy
- **WHEN** two articles differ only in `site`, `path`, `publishedAt`, `updatedAt`, `tags` or other uncounted fields
- **THEN** they are not modified

#### Scenario: Changed content
- **WHEN** the title, description, Markdown text, cover image or the blob behind a shown image differs
- **THEN** they are modified

#### Scenario: Body that cannot be compared
- **WHEN** either article has a body that is not Markpub
- **THEN** the rule raises an error instead of answering

### Requirement: Public record rules are documented
`docs/public-records.md` SHALL give the rules for the four records and list every field the spec does not have and every default choice made on 2026-12-24.

#### Scenario: Reviewing the choices
- **WHEN** someone reads the document before the types are published
- **THEN** they find each added field and default choice listed
