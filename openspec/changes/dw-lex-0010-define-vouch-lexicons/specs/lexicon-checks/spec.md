# Spec Delta

## ADDED Requirements

### Requirement: Examples of method errors
An example of a method MAY have an `error` part, `{"error": <name>, "message"?: <text>}`. Validation SHALL accept it only when the Lexicon declares that error name.

#### Scenario: Declared error
- **WHEN** a valid example shows an error that the method declares
- **THEN** validation passes

#### Scenario: Undeclared error
- **WHEN** an example shows an error name that the method does not declare
- **THEN** its validator refuses it
