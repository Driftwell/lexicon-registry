# registry-search Specification

## Purpose

Finds existing Lexicons by name or description, ours first and then the network's, without trusting or depending on the network.

## Requirements

### Requirement: Our matches come first
One search box SHALL take a name or a description. Matches among our Lexicons SHALL come from our own data and be listed before any network result. A network result with the type name of one of ours SHALL NOT be listed again.

#### Scenario: Search "license"
- **WHEN** a person searches "license" and both sources have matches
- **THEN** the first result is our license statement, and every Lexicon of ours is listed before the network results

#### Scenario: Search by description
- **WHEN** the words are only in a type's description
- **THEN** that type is found

### Requirement: Results say who publishes them and link to the source
Each result SHALL say whether it is published by its DNS authority and SHALL link to its source. Ours SHALL count as published by the authority only in the `published` state. Network results from another publisher SHALL be marked as not published by the authority.

#### Scenario: Copy from another publisher
- **WHEN** the network returns a Lexicon whose publisher is not the DNS authority of its name
- **THEN** it is marked so, and links to its page at the source

#### Scenario: Unpublished type of ours
- **WHEN** a result is a type of ours in the `ready` state
- **THEN** it is marked as not published and links to its page and file

### Requirement: Network search is off by default
The system SHALL send no request to the network source unless the setting `NETWORK_SEARCH` is `on`. When it is off, the page SHALL say that only our Lexicons were searched.

#### Scenario: Default
- **WHEN** a person searches with `NETWORK_SEARCH` unset
- **THEN** our matches are shown and no request leaves the server

### Requirement: Our Lexicons stay searchable without the network
When the network source fails, answers late, answers with something that cannot be read, or is over its limits, the system SHALL still return our matches within the timeout, and SHALL say that network results are missing. It SHALL NOT present such a failure as "no network results".

#### Scenario: Source failing
- **WHEN** the source answers with an error or refuses the connection
- **THEN** our matches are shown with a note that network results are missing

#### Scenario: Source not answering
- **WHEN** the source does not answer
- **THEN** the same happens once the timeout passes

#### Scenario: Unreadable answer
- **WHEN** the answer does not have the expected form
- **THEN** the same happens

### Requirement: Network answers are untrusted
The system SHALL show network text, including schemas, only as escaped text, never as HTML or as a link target of its choosing, and SHALL refuse an answer over a size limit and a schema nested deeper than a fixed limit.

#### Scenario: HTML in a schema
- **WHEN** a description in a network result or schema contains HTML
- **THEN** the page shows it as text and runs nothing

#### Scenario: Oversized answer
- **WHEN** an answer is larger than the limit
- **THEN** it is not read further and network results count as missing

#### Scenario: Deeply nested schema
- **WHEN** a network schema is nested deeper than the limit
- **THEN** its page and the lookup answer that the source cannot show it, and our Lexicons stay searchable

### Requirement: Network answers are cached briefly
The system SHALL reuse a successful network answer for the same request for a short time, keep a bounded number of them in memory only, and not cache failures.

#### Scenario: Repeated search
- **WHEN** the same search is made twice within the cache time
- **THEN** the source is asked once

### Requirement: Request rate is limited
The system SHALL limit how many requests one client may make in a period, answering further ones with status 429, and SHALL limit how many requests it sends to the network source.

#### Scenario: Too many requests
- **WHEN** one client goes over the limit
- **THEN** it gets status 429 with the time to wait, and others are still served

### Requirement: No personal data or search history is stored
The system SHALL NOT write to disk or to its logs any search text, client address or other personal data, and SHALL set no cookie. What it keeps in memory for the cache and the rate limit SHALL expire.

#### Scenario: A search
- **WHEN** a person searches
- **THEN** the server's output holds neither the text nor the address, and the response sets no cookie
