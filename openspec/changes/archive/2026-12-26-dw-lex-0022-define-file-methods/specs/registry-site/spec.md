# Spec Delta

## MODIFIED Requirements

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
