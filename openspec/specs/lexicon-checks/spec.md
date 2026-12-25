# lexicon-checks Specification

## Purpose

States what every Lexicon of ours must satisfy before it is accepted, so that mistakes are caught before publication makes them permanent.

## Requirements

### Requirement: Lexicon lint warnings fail validation
Validation SHALL run `goat lex lint` on every Lexicon in `lexicons/` and fail on any error or warning. A warning SHALL pass only if `lint-exceptions.json` lists its type and lint rule with a non-empty reason. Errors cannot be excused.

#### Scenario: Unlisted warning
- **WHEN** a Lexicon has a lint warning that is not listed
- **THEN** validation fails and names the type and rule

#### Scenario: Listed warning
- **WHEN** the warning is listed with a reason
- **THEN** the lint step passes

#### Scenario: Exception that is not needed
- **WHEN** a listed exception matches no warning, or has no reason
- **THEN** validation fails

### Requirement: Each Lexicon has valid and invalid examples
Each Lexicon in `lexicons/` SHALL have at least one valid and one invalid JSON example under `packages/lexicons/examples/<type name>/`. Validation SHALL check every example with the generated validators and fail if a valid one is rejected or an invalid one is accepted.

#### Scenario: Missing kind
- **WHEN** a Lexicon has no valid example or no invalid example
- **THEN** validation fails and names the type

#### Scenario: Invalid example that validates
- **WHEN** an example under `invalid/` is accepted by its validator
- **THEN** validation fails and names the file

#### Scenario: Example without a Lexicon
- **WHEN** an example folder or file cannot be matched to a Lexicon definition
- **THEN** validation fails instead of skipping it

### Requirement: Each Lexicon has a status entry
`lexicons/status.json` SHALL list exactly our types, each with a `group` (`stage-1`, `vouch`, `registry`, `stage-4` or `stage-5`) and a `state` (`draft`, `ready` or `published`). A `published` entry SHALL also have the record's `uri` and `cid`.

#### Scenario: Missing or extra entry
- **WHEN** a Lexicon has no entry, or an entry has no Lexicon
- **THEN** validation fails and names the type

#### Scenario: Incomplete entry
- **WHEN** an entry has an unknown group or state, or is `published` without `uri` and `cid`
- **THEN** validation fails

#### Scenario: No Lexicons yet
- **WHEN** `lexicons/` holds no Lexicon and the status file is empty
- **THEN** every Lexicon check passes

### Requirement: Modelling rules are documented
`docs/conventions.md` SHALL state the modelling rules taken from the atproto Style Guide and explain each check that validation runs on Lexicons, including how to satisfy it.

#### Scenario: Author of a new Lexicon
- **WHEN** someone adds a Lexicon following `docs/conventions.md`
- **THEN** they know which files to add and which rules to follow

### Requirement: Examples of method errors
An example of a method MAY have an `error` part, `{"error": <name>, "message"?: <text>}`. Validation SHALL accept it only when the Lexicon declares that error name.

#### Scenario: Declared error
- **WHEN** a valid example shows an error that the method declares
- **THEN** validation passes

#### Scenario: Undeclared error
- **WHEN** an example shows an error name that the method does not declare
- **THEN** its validator refuses it
