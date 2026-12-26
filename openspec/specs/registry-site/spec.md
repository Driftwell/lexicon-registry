# registry-site Specification

## Purpose

Lets a person understand our Lexicons without reading JSON, and see what exists before defining a new type.

## Requirements

### Requirement: A page for each of our Lexicons
The site SHALL have a page for every Lexicon in `lexicons/`, generated from the repository's files, that shows its purpose, its state from `lexicons/status.json`, the fields of each definition (name, type, required, limits, description), its examples marked valid or invalid, and its JSON. Third-party Lexicons SHALL NOT be listed as ours.

#### Scenario: Read a type
- **WHEN** a person opens the page of the license statement
- **THEN** it shows the purpose, the state, the fields `subject`, `license`, `attribution` and `createdAt` with which are required, and the examples

#### Scenario: A type is added
- **WHEN** a Lexicon with a status entry is added to the files the site reads
- **THEN** it has a page and appears in the list of our types

### Requirement: Rules the schema cannot express
The page of a type SHALL show the rules that the documents in `docs/` give for it.

#### Scenario: Read the rules
- **WHEN** a person opens the page of the license statement
- **THEN** it says that a statement counts only in the same account as its subject, and which license values are accepted

### Requirement: Version history
The page of a type SHALL show the entries of `CHANGELOG.md` that name it, each under its version or as unreleased.

#### Scenario: Released type
- **WHEN** a person opens the page of a type added in 0.1.0
- **THEN** the history shows that entry under 0.1.0

### Requirement: How to get a type
A published type SHALL show its URI, its CID and the command `lex install <type name>`. Any other type SHALL say "not published yet" and show how to install the types package from the repository, without a `lex install` command.

#### Scenario: Published type
- **WHEN** the status file marks a type as published with a URI and CID
- **THEN** its page shows both and the `lex install` command

#### Scenario: Unpublished type
- **WHEN** a type is `draft` or `ready`
- **THEN** its page says "not published yet" and shows the package install command

### Requirement: Pages for rules and format documents
The site SHALL render the documents in `docs/` that describe rules and formats (public records, images, address proof, registry queries, service listing, vouches, layer records, connect requests, layer methods, planned moves, files of private items, conventions and reuse review). It SHALL NOT serve `docs/spec.md`. Links between served documents SHALL stay on the site, and links to other repository files SHALL point to the repository.

#### Scenario: Read a document
- **WHEN** a person opens the images document
- **THEN** it is shown as a page

#### Scenario: The spec
- **WHEN** a person asks the site for the spec document, or follows a link to it
- **THEN** the site does not serve it, and the link leads to the repository

#### Scenario: Service listing rules
- **WHEN** a person opens the page of the service record
- **THEN** it shows the proof rules, and the service listing document is served

#### Scenario: Move protocol
- **WHEN** a person opens the page of `layer.confirmMove`
- **THEN** it shows the rules of the call, and the move document is served

#### Scenario: File rules
- **WHEN** a person opens the page of `layer.getFile` or `layer.uploadFile`
- **THEN** it shows the rules of the method, and the files document is served

### Requirement: Before you create
The site SHALL have a "Before you create" page with a search box that tells the reader to search, to prefer reuse, to extend an existing Lexicon with optional fields only if they own it, and else to define a new one and publish it.

#### Scenario: Open the page
- **WHEN** a person opens the page
- **THEN** it shows those steps and a search box

### Requirement: Usable by keyboard, on a phone and with assistive technology
Every page SHALL work with the keyboard alone and without scripts, SHALL fit a narrow phone screen without horizontal scrolling of the page, and SHALL pass an automatic accessibility check.

#### Scenario: Keyboard search
- **WHEN** a person uses only the keyboard to reach the search box, search "license" and open the first result
- **THEN** they arrive on that type's page with a visible focus at each step

#### Scenario: Narrow screen
- **WHEN** a page is shown 360 pixels wide
- **THEN** the page does not scroll sideways

#### Scenario: Accessibility check
- **WHEN** the check runs on each kind of page
- **THEN** it reports no violations

### Requirement: Runs from settings without a database
The site SHALL start as one server process with no database, take its settings from the environment, and have a container image definition. `docs/registry-site.md` SHALL list every setting and how to run the site. An invalid setting SHALL stop the start with a message naming it.

#### Scenario: Container
- **WHEN** the image is built and a container is started from it
- **THEN** it answers a search request

#### Scenario: Invalid setting
- **WHEN** `NETWORK_SEARCH` has a value other than `on` or `off`
- **THEN** the server does not start and names the setting
