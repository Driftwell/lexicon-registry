# lexicon-publishing Specification

## Purpose

States how our Lexicons are published to an AT Protocol account, so that nothing is made public by mistake and the repository records what was published.

## Requirements

### Requirement: Selecting what to publish
`scripts/publish-lexicons` SHALL take either type names or one group (`stage-1`, `vouch`, `registry`, `stage-4`, `stage-5`) as listed in `lexicons/status.json`. A group SHALL leave out its `draft` types and name each one as skipped.

#### Scenario: Group with a draft
- **WHEN** a group holds `ready` types and a `draft` type
- **THEN** the list holds only the `ready` types, and the draft is reported as skipped

#### Scenario: Nothing to select
- **WHEN** a name is unknown, or a group has no type that can be published
- **THEN** the command fails and writes nothing

### Requirement: Dry run by default
Without `--confirm` the command SHALL write nothing, to the network or the repository. It SHALL show the target account and, for each type, whether it would be created, updated or left as it is, and print the exact list, each item being a type name and the CID of its content. It SHALL NOT need the password.

#### Scenario: Dry run
- **WHEN** the command runs without `--confirm`
- **THEN** the account and `lexicons/status.json` are unchanged, and the list is printed

### Requirement: Writing needs the printed list
The command SHALL write only when `--confirm` is given with exactly the list that the dry run of the same selection prints now.

#### Scenario: Missing or different list
- **WHEN** `--confirm` has no list, or lacks, adds or changes an item
- **THEN** the command fails and writes nothing

#### Scenario: File changed after the dry run
- **WHEN** a selected Lexicon was edited after its list was printed
- **THEN** the old list is refused

### Requirement: Unsafe publications are refused
The dry run and the writing run SHALL refuse the whole selection, naming each reason, for: the placeholder namespace; a `draft` type; a type that fails lint; a breaking change to a published type; a missing DNS record; or a DNS record that names another account.

#### Scenario: Placeholder namespace or draft
- **WHEN** the namespace is the placeholder, or a type named explicitly is `draft`
- **THEN** the command fails and writes nothing

#### Scenario: Lint failure
- **WHEN** a Lexicon has a lint error or an unlisted warning
- **THEN** the command fails and writes nothing

#### Scenario: Breaking change to a published type
- **WHEN** a type that is marked `published`, or already has a record in the account, differs from it in a breaking way
- **THEN** the command fails and writes nothing

#### Scenario: DNS record
- **WHEN** `_lexicon.<domain of the type>` has no `did=` value, more than one, or one naming another account
- **THEN** the command fails and names the DNS name it asked for

### Requirement: Only released content is published
The command SHALL refuse a type whose file in `lexicons/` differs from, or is missing in, the copy of the last package release.

#### Scenario: Unreleased change
- **WHEN** a selected Lexicon was changed or added after the last release
- **THEN** the command fails and says to release first

### Requirement: Lexicons are written as schema records
Each Lexicon SHALL be written as a `com.atproto.lexicon.schema` record in the publishing account, with the type name as record key and the content of the file. The records of one run SHALL be written together: all of them or none. A record that already has the same content SHALL NOT be written again.

#### Scenario: First publication
- **WHEN** a confirmed run publishes a group
- **THEN** each type can be read back under its name with the content of its file

#### Scenario: Refused write
- **WHEN** the server refuses the writes
- **THEN** no record of the run exists and `lexicons/status.json` is unchanged

### Requirement: Publication is recorded
After a successful run the command SHALL set each selected type in `lexicons/status.json` to `published` with the `uri` and `cid` of its record. The repository checks SHALL still pass afterwards.

#### Scenario: Status after publishing
- **WHEN** a run succeeds
- **THEN** each selected type is `published` with `uri` and `cid`, also one whose record was already there

#### Scenario: Checks after a real publication
- **WHEN** the namespace was changed and every non-draft type is marked `published`
- **THEN** `scripts/checks.sh` passes

### Requirement: Credentials stay secret
The account and password SHALL come from environment variables. The password and session tokens SHALL NOT be printed, logged or written to a file, also when a request fails.

#### Scenario: Failed login
- **WHEN** the password is wrong
- **THEN** the output says that login failed and does not hold the password

### Requirement: Test mode stays local
A test namespace (first label `test`) SHALL be publishable only in test mode, and test mode SHALL accept only a test namespace, with a PDS and an identity directory on the local machine.

#### Scenario: Test mode against another server
- **WHEN** test mode is on and the PDS or identity directory is not local
- **THEN** the command fails before it sends a request there

#### Scenario: Wrong namespace for the mode
- **WHEN** a test namespace is used outside test mode, or another namespace in test mode
- **THEN** the command fails

### Requirement: Publishing steps are written down
`docs/publishing.md` SHALL give a person every step from choosing the namespace to the check afterwards: the DNS records of each group, how to undo a mistake and its limits, and a checklist to repeat for each stage. Following it SHALL need only a domain, DNS access and an account, besides a checkout of the repository.

#### Scenario: Person who publishes a stage
- **WHEN** a person follows the document for a group
- **THEN** they know which DNS records to add, which commands to run and what to approve
