# licensing Specification

## Purpose

States under which license this repository and its package may be reused, keeps the notices of third-party material, and stops distributed parts from taking on incompatible licenses.

## Requirements

### Requirement: The repository and the package carry Apache-2.0
The repository root and `packages/lexicons` SHALL each hold a `LICENSE` file with the complete, unchanged Apache-2.0 text, and every `package.json` of the repository SHALL name `Apache-2.0` and stay private.

#### Scenario: Package installed from a commit
- **WHEN** a project installs the types package from a commit
- **THEN** the installed folder holds `LICENSE`, and its `package.json` names `Apache-2.0`

### Requirement: Third-party notices are kept
The installed package SHALL carry the copyright and permission notices of the third-party Lexicons that its generated code is made from. The README SHALL say that third-party material keeps its own licenses.

#### Scenario: Installed package
- **WHEN** a project installs the types package
- **THEN** it holds a notice for every source of the Lexicons in `third-party-lexicons/`

### Requirement: The license check is recorded
`docs/licenses.md` SHALL record the date of the check, the licenses of all packages in the lock file and of the third-party material in the repository, and name the unusual or unclear cases.

#### Scenario: Reader looks up what was checked
- **WHEN** a reader opens `docs/licenses.md`
- **THEN** it shows what is distributed, under which licenses, and what Apache-2.0 does not cover

### Requirement: Validation checks the license declarations
Validation SHALL fail when a `package.json` of the repository does not name `Apache-2.0`, or a required `LICENSE` file is missing or is not the Apache-2.0 text.

#### Scenario: Manifest without the license
- **WHEN** a `package.json` has no `license` field, or another value
- **THEN** validation fails and names the file

#### Scenario: Missing or edited license file
- **WHEN** either `LICENSE` file is removed or its text changed
- **THEN** validation fails and names the file

### Requirement: Validation checks distributed dependencies
Validation SHALL fail when a runtime dependency, direct or transitive, of the types package or the registry site has a license outside the allowed list, has no readable license, or cannot be inspected. Development dependencies are not checked.

#### Scenario: Disallowed license
- **WHEN** a transitive runtime dependency is under `GPL-3.0-only`
- **THEN** validation fails and names the package, its version and its license

#### Scenario: Choice of licenses
- **WHEN** a dependency offers `Apache-2.0 OR MIT`, or any choice with an allowed option
- **THEN** it passes

#### Scenario: Combined or unknown license
- **WHEN** a dependency requires a license that is not allowed together with an allowed one, or states none
- **THEN** validation fails
