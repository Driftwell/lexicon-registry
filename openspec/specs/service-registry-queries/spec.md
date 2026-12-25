# service-registry-queries Specification

## Purpose

Defines the public queries by which apps find services in a registry, and what a registry answers about each listing.

## Requirements

### Requirement: Two public queries
The group `registry` SHALL have the queries `searchServices` and `getServices`. Their descriptions SHALL say that they are public, need no authentication, and that a listing is not a review.

#### Scenario: Typed call
- **WHEN** a client calls both with the generated types against a mock server that uses them
- **THEN** each call completes and the response passes validation

### Requirement: Search services
`searchServices` SHALL take optional text `q`, optional `kind`, `limit` (1 to 100, default 25) and `cursor`, and return `services` and an optional `cursor`. Its description SHALL state that every result is `active`.

#### Scenario: No parameter
- **WHEN** a request has no parameter
- **THEN** it is valid and `limit` is 25

#### Scenario: Wrong limit
- **WHEN** `limit` is 0 or 101
- **THEN** validation fails

### Requirement: Get services by address
`getServices` SHALL take `uris`, 1 to 50 addresses of service records, and return one result for each in the same order, including those it has not found.

#### Scenario: Unknown address
- **WHEN** one of the addresses is unknown to the registry
- **THEN** its result has that address and the status `not-found`

#### Scenario: Too many
- **WHEN** a request has 51 addresses, or none
- **THEN** validation fails

### Requirement: Status of a service result
A result SHALL require `uri` and `status`. The status values and public `reason` values SHALL be those of editor results. `invalid` SHALL also cover a listing without a passed proof or without a valid `app` record.

#### Scenario: No proof
- **WHEN** neither proof passes for a listing
- **THEN** its status is `invalid` and it is not in search results

### Requirement: Content of an active result
An `active` result SHALL carry an `active` part with the CID and content of the service record and of its `app` record, the checked host, the proof that passed (`handle` or `file`) and when it was checked.

#### Scenario: Complete result
- **WHEN** an `active` result has all of these
- **THEN** it is accepted

#### Scenario: Missing proof
- **WHEN** an `active` part does not say which proof passed
- **THEN** validation fails

### Requirement: Results agree with themselves
The package SHALL give a rule function for results. Only `active` results carry the `active` part or its fields, and no `reason`. In an active one, the record passes the record rules for the account in `uri`, `app` is a valid record of the type that the record's `app` names, and the host is that of `url`.

#### Scenario: Hidden result with content
- **WHEN** a `hidden` result carries the `active` part or one of its fields
- **THEN** the rule refuses it

#### Scenario: Wrong host
- **WHEN** the checked host differs from the host of `url`
- **THEN** the rule refuses the result

### Requirement: No usage signals
Results SHALL NOT have ratings, user counts or lists of accounts that use a service. The `app` content SHALL NOT include `accountIndicators`, and the rule function SHALL refuse a result that does.

#### Scenario: App record with indicators
- **WHEN** a result passes on `accountIndicators`
- **THEN** the rule refuses it
