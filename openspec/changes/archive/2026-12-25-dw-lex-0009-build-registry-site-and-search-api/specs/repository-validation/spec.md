# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Validation does not use the network source
Tests run by validation SHALL NOT call Lexicon Garden; they SHALL use recorded samples of its answers, or ones built from its documentation and marked as such.

#### Scenario: Source unreachable
- **WHEN** validation runs where Lexicon Garden cannot be reached
- **THEN** the tests of the network source still pass
