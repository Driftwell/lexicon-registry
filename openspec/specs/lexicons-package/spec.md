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
