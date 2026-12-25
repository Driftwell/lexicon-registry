# content-origin Specification

## Purpose

Lets an author state how a public record was made, without ever letting a missing or unknown tag read as human-made.

## Requirements

### Requirement: Origin tag record
`org.example.content.origin` SHALL be a record keyed by `tid` that requires `subject` (a strong reference), `origin` and `createdAt`, with `human`, `ai-assisted` and `ai-generated` in `knownValues`, and allows `responsible` (the DID of who answers for an automated account).

#### Scenario: Spec example
- **WHEN** the origin tag example of the spec, with a full CID, is validated
- **THEN** it passes

#### Scenario: Subject without a CID
- **WHEN** `subject` has no `cid`
- **THEN** validation fails

### Requirement: The record states its limits
The description SHALL state that the tag is the author's claim and not proof, that apps MUST NOT show untagged content as human-made, and that apps MUST treat an unknown value as not stated.

#### Scenario: Reading the schema
- **WHEN** a developer reads only the Lexicon
- **THEN** they find the three rules

### Requirement: Reading an origin
The origin rule SHALL return the known value of a tag, and "not stated" for a missing tag or an unknown value. It MUST NOT return `human` unless the tag says `human`.

#### Scenario: Known value
- **WHEN** the tag says `ai-assisted`
- **THEN** the result is `ai-assisted`

#### Scenario: Missing or unknown
- **WHEN** there is no tag, or its value is `Human` or `robot`
- **THEN** the result is "not stated"
