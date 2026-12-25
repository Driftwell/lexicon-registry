# Spec Delta

## ADDED Requirements

### Requirement: Our types are usable without the namespace
The package SHALL export the types, validators and type names of our Lexicons under their group and name (such as `license.statement`), so that consumer code never writes the namespace. The type name SHALL be available as a constant.

#### Scenario: Validate a license statement
- **WHEN** a consumer validates a statement with `license.statement` and takes its `$type` from there
- **THEN** a valid statement is accepted and one without `subject.cid` is rejected

#### Scenario: Namespace changed
- **WHEN** the namespace is changed with `set-namespace`
- **THEN** the same consumer code compiles and works with the new type names

### Requirement: Raw Lexicons and vectors can be imported
The package SHALL hold our Lexicon JSON, byte for byte, in `dist/lexicons/` in the path of each type name, and the test vectors in `vectors/`. Both SHALL be importable by package path, as `lexicons/...` and `vectors/...`.

#### Scenario: Import a Lexicon and a vector file
- **WHEN** a consumer imports a Lexicon and a vector file from the installed package
- **THEN** it gets their JSON

#### Scenario: Stale copy
- **WHEN** a Lexicon changes and `dist/lexicons/` is not rebuilt
- **THEN** validation fails and names the file

### Requirement: Consumers have a guide
`packages/lexicons/README.md` SHALL say how to install from a full commit hash, find the current commit, update, validate a record, use a rule function and reach the raw Lexicons and vectors. It SHALL say that the images object is a draft, and that changing the namespace breaks consumers and records already written.

#### Scenario: Following the guide
- **WHEN** the guide's code examples are compiled and run in an empty project with the installed package
- **THEN** they succeed
