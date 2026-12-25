# namespace-setting Specification

## Purpose

Keeps the namespace a single setting while it is a placeholder, and stops placeholder or unfinished types from being published.

## Requirements

### Requirement: One namespace setting
`namespace.json` SHALL hold the namespace of our types. Validation SHALL fail if a Lexicon's `id` is outside it or does not match its file path.

#### Scenario: Type outside the namespace
- **WHEN** a Lexicon in `lexicons/` has an `id` outside the namespace or a path that differs from its `id`
- **THEN** validation fails and names the file

### Requirement: One command changes the namespace
`pnpm run set-namespace <new>` SHALL replace the namespace in file paths, type names, references, released copies, generated and built code, examples, vectors, settings and documents. Only `docs/spec.md` and `CHANGELOG.md` SHALL stay as they are.

#### Scenario: Second namespace
- **WHEN** the command runs on a copy of the repository with a second namespace
- **THEN** neither the old dotted nor the old path form is left outside those two files, and the checks pass

#### Scenario: Refused change
- **WHEN** the new value is not a valid namespace, collides with a third-party Lexicon, contains the old one, or any type is `published`
- **THEN** the command fails and changes nothing

### Requirement: Test vectors are reproducible
Vectors that hold signatures or hashes SHALL be written by a generator script from fixed test keys and fixed times. Validation SHALL fail if the committed files differ from a fresh run, and changing the namespace SHALL regenerate them.

#### Scenario: Vector edited by hand
- **WHEN** a generated vector file is edited, added or removed by hand
- **THEN** validation fails and names the file

#### Scenario: Namespace changed
- **WHEN** a signed vector contains a type name and the namespace changes
- **THEN** its signature is made again and matches the new content

### Requirement: Publish guard
The repository SHALL provide a function that refuses publication while the namespace is the placeholder, or when a requested type is `draft`, has no status entry or is outside the namespace.

#### Scenario: Placeholder namespace
- **WHEN** the namespace is the placeholder
- **THEN** the guard refuses, even for a `ready` type

#### Scenario: Draft type
- **WHEN** a requested type is `draft`
- **THEN** the guard refuses and names it

#### Scenario: Guard after a namespace change
- **WHEN** the namespace has been changed to a real one and the type is `ready`
- **THEN** the guard allows it
