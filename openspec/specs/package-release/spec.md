# package-release Specification

## Purpose

Makes each version of the types package a deliberate step in the repository, with a changelog entry and a copy of the released Lexicons to compare later changes with.

## Requirements

### Requirement: One command releases a version
`pnpm run release <version>` SHALL set the package's `version`, build `dist/`, and make `lexicons-released/` an exact copy of `lexicons/`. It MUST NOT commit, push, tag or publish anything.

#### Scenario: First release
- **WHEN** the command runs with `0.1.0` and the changelog has an entry for it
- **THEN** the manifest says `0.1.0`, `dist/` is current and `lexicons-released/` equals `lexicons/`

#### Scenario: Removed Lexicon
- **WHEN** `lexicons-released/` holds a file that `lexicons/` no longer has, and the release is allowed
- **THEN** the file is gone after the release

### Requirement: A release needs a changelog entry
The command SHALL refuse a version that has no section of its own with at least one entry in `CHANGELOG.md`, and SHALL then change nothing.

#### Scenario: No entry
- **WHEN** the changelog has only an `Unreleased` section, or an empty section for the version
- **THEN** the command fails, names the version and changes no file

### Requirement: Versions move forward on 0.x
The command SHALL accept only `0.<middle>.<last>` while the namespace is a placeholder. It SHALL refuse a version lower than the present one, and the present one if `lexicons/` differs from `lexicons-released/`.

#### Scenario: Refused versions
- **WHEN** the version is `1.0.0` under the placeholder namespace, is not of that form, or is lower than the present one
- **THEN** the command fails and changes nothing

#### Scenario: Changed Lexicons, same number
- **WHEN** a Lexicon changed since the last release and the present version is given again
- **THEN** the command fails and changes nothing

### Requirement: A release cannot hide a breaking change
Before writing, the command SHALL compare `lexicons/` with `lexicons-released/`. It SHALL refuse a breaking change of a published type, and one of another type that no `Breaking:` line names, under `Unreleased` or under the version being released. A release with a breaking change SHALL raise the middle number.

#### Scenario: Undeclared breaking change
- **WHEN** a released type gained a required field and no `Breaking:` line names it
- **THEN** the command fails, names the type and leaves `lexicons-released/` as it was

#### Scenario: Declared breaking change
- **WHEN** the version's section has a `Breaking:` line with the type and the middle number rises
- **THEN** the release succeeds
