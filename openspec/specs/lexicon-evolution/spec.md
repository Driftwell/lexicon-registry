# lexicon-evolution Specification

## Purpose

Refuses changes that would break records or consumers, by comparing our Lexicons with the copy made at the last package release.

## Requirements

### Requirement: Breaking changes are detected against the released copy
Validation SHALL compare `lexicons/` with `lexicons-released/` and report breaking changes, without using git history or the network. A change is compatible only if it is known to be safe; any other difference is breaking.

#### Scenario: Optional field added
- **WHEN** an optional field is added
- **THEN** the check passes

#### Scenario: Unsafe field changes
- **WHEN** a required field is added or removed, a field changes type or is renamed, or a required field becomes optional or the reverse
- **THEN** the check reports a breaking change naming the type and the place

#### Scenario: Unions and limits
- **WHEN** a closed union changes, or a limit is added or made stricter
- **THEN** the check reports a breaking change

#### Scenario: Type removed
- **WHEN** a released Lexicon or definition is no longer present
- **THEN** the check reports a breaking change

#### Scenario: Nothing released
- **WHEN** `lexicons-released/` does not exist
- **THEN** the check passes, unless a type is `published`

### Requirement: Published types never break
A breaking change to a `published` type SHALL fail, whatever the changelog says. A type counts as published if the current or the released status says so. A `published` type without a released copy SHALL fail.

#### Scenario: Published type changed
- **WHEN** a published type has a breaking change and the changelog has a `Breaking:` line for it
- **THEN** validation fails and says the change needs a new name

#### Scenario: State set back
- **WHEN** a type is `published` in the released status and `draft` in the current one
- **THEN** it is still treated as published

### Requirement: Other breaking changes are declared
A breaking change to a type that is not published SHALL fail unless the `Unreleased` section of `CHANGELOG.md` has a line that starts with `Breaking:` (after an optional list marker) and names the full type name.

#### Scenario: Declared change
- **WHEN** such a line names the changed type
- **THEN** the check passes

#### Scenario: Undeclared or old declaration
- **WHEN** there is no such line, or it names another type, or it is under a released version
- **THEN** the check fails and names the type
