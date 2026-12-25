# repository-validation Specification

## Purpose

Gives anyone, including an unattended session, one command that tells whether a clean clone of this repository is sound.

## Requirements

### Requirement: One command validates a clean clone
`bash scripts/validate.sh` SHALL install what it needs, then run lint, type checks, tests (browser tests included) and the build. It SHALL need only Node.js 22.19 or later, common shell tools and network access, with no root, account or secret. It SHALL exit 0 only if every step passed.

#### Scenario: Clean clone
- **WHEN** the command runs on a clean clone on Linux where pnpm, goat and the test browser are not installed
- **THEN** it installs them without root, runs every step and exits 0 in well under 60 minutes

#### Scenario: A step fails
- **WHEN** any install, lint, type check, test or build step fails
- **THEN** the command exits with a non-zero status

#### Scenario: Unsupported Node.js
- **WHEN** the command runs on a Node.js version older than 22.19
- **THEN** it stops with a message naming the required version

#### Scenario: Missing browser libraries
- **WHEN** the test browser needs system libraries that an apt-based system does not have
- **THEN** the command fetches them into a folder that git ignores, without root or a system-wide install

### Requirement: Downloaded tools are verified
The command SHALL run a downloaded `goat` binary only if the SHA-256 of its release archive matches the value kept in the repository. The download SHALL go into a folder that git ignores.

#### Scenario: Checksum mismatch
- **WHEN** the archive does not match the recorded SHA-256
- **THEN** the command fails without running the binary

### Requirement: Committed build output must be current
The command SHALL fail if a fresh build differs in any file from `packages/lexicons/dist/`, and SHALL NOT modify that folder.

#### Scenario: Manual change in the built files
- **WHEN** a file in `dist/` is edited, added or removed by hand, whether or not the change is committed
- **THEN** the command fails and names the differing file

#### Scenario: Built file ignored by git
- **WHEN** an ignore rule would keep a file in `dist/` out of git
- **THEN** the command fails and names the file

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

### Requirement: Validation does not use the network source
Tests run by validation SHALL NOT call Lexicon Garden; they SHALL use recorded samples of its answers, or ones built from its documentation and marked as such.

#### Scenario: Source unreachable
- **WHEN** validation runs where Lexicon Garden cannot be reached
- **THEN** the tests of the network source still pass
