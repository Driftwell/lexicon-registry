# Spec Delta

## ADDED Requirements

### Requirement: The package installs from a commit
Validation SHALL commit the present working files, committed or not, to a temporary repository, install the package from that commit into an empty TypeScript project, compile it, and validate one record of each of our types. It SHALL NOT change this repository.

#### Scenario: Uncommitted work
- **WHEN** the working files hold a change that is not committed
- **THEN** the installed package has that change

#### Scenario: Package that cannot be used
- **WHEN** a file that the package needs is left out, a type has no valid example, or a validator rejects its example
- **THEN** validation fails

### Requirement: The install test accepts a GitHub commit
The install test SHALL also run against a named commit of the public GitHub repository, with an option to check only that the package installs and loads.

#### Scenario: Commit from before the first release
- **WHEN** it runs with the load-only option against such a commit
- **THEN** it passes if the package installs and can be imported
