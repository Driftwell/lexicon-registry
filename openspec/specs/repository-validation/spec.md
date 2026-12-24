# repository-validation Specification

## Purpose

Gives anyone, including an unattended session, one command that tells whether a clean clone of this repository is sound.

## Requirements

### Requirement: One command validates a clean clone
`bash scripts/validate.sh` SHALL install what it needs, then run lint, type checks, tests and the build. It SHALL need only Node.js 22.19 or later, common shell tools and network access, with no root, account or secret. It SHALL exit 0 only if every step passed.

#### Scenario: Clean clone
- **WHEN** the command runs on a clean clone on Linux where pnpm and goat are not installed
- **THEN** it installs them without root, runs every step and exits 0 in well under 60 minutes

#### Scenario: A step fails
- **WHEN** any install, lint, type check, test or build step fails
- **THEN** the command exits with a non-zero status

#### Scenario: Unsupported Node.js
- **WHEN** the command runs on a Node.js version older than 22.19
- **THEN** it stops with a message naming the required version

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
