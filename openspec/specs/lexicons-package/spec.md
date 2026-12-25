# lexicons-package Specification

## Purpose

Provides the shared types and validators that other projects install from a commit of this repository.

## Requirements

### Requirement: Committed package usable without a build
`packages/lexicons/` SHALL hold the package `@driftwell/lexicons` with its built JavaScript and type declarations committed in `dist/`. Installing it SHALL require no build, prepare or install script, and its dependencies SHALL be ordinary npm versions.

#### Scenario: Import from a fresh clone
- **WHEN** code imports `@driftwell/lexicons` using the committed `dist/`
- **THEN** it gets the generated types and validators

### Requirement: The package cannot be published by accident
The package SHALL be marked `"private": true`.

#### Scenario: Publish attempt
- **WHEN** someone tries to publish the package to npm
- **THEN** the package manager refuses

### Requirement: Validators are generated from Lexicon JSON
The package's types and validators SHALL be generated from the Lexicons in `lexicons/` and `third-party-lexicons/`, never written by hand. It SHALL include `com.atproto.repo.strongRef`.

#### Scenario: Strong reference validation
- **WHEN** the `com.atproto.repo.strongRef` validator gets a value with a valid AT URI and CID
- **THEN** it accepts it, and it rejects a value that misses either field or has a wrong format

### Requirement: Builds are reproducible
Building again from the same sources and locked dependencies SHALL produce byte-identical files.

#### Scenario: Second build
- **WHEN** the package is built twice from the same commit
- **THEN** both outputs have the same files with the same bytes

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
