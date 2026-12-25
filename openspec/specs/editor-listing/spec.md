# editor-listing Specification

## Purpose

Lets an editor's publisher list it as a public record that anyone can index into a registry.

## Requirements

### Requirement: Editor record
`org.example.layer.editor` SHALL be a record keyed by `tid` that requires `name`, `version`, `collections` (one or more type names), `bundle` (an `application/zip` blob) and `createdAt`, and allows `bodyFormats` (type names), `description` and `homepage`. The bundle SHALL have no size limit in the schema.

#### Scenario: Spec example
- **WHEN** the editor example of the spec, with a full blob reference, is validated
- **THEN** it passes

#### Scenario: No types
- **WHEN** `collections` is empty
- **THEN** validation fails

#### Scenario: Wrong bundle type
- **WHEN** the bundle's MIME type is not `application/zip`
- **THEN** validation fails

### Requirement: The record states how versions are replaced
The description SHALL state that there is one record per editor and a new version replaces it at the same address, that the PDS may then delete the old bundle, that an app must keep its own copy of an approved bundle and ask the owner before using a new one, and that bundles of at most 5 MB are recommended.

#### Scenario: Reading the schema
- **WHEN** a developer reads only the Lexicon
- **THEN** they find these rules

### Requirement: Homepage links use HTTPS
The homepage rule SHALL accept only absolute `https:` URLs, and the description of `homepage` SHALL say so.

#### Scenario: Other scheme
- **WHEN** the rule gets an `http:` or `javascript:` URL
- **THEN** it rejects it
