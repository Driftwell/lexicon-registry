# grant-listing Specification

## Purpose

Lets a service or person see exactly the access they hold on an owner's layer, and nothing about anyone else's.

## Requirements

### Requirement: listGrants lists the caller's own active access
`listGrants` SHALL take `owner`, `cursor` and `limit` (1 to 100, default 50) and return the caller's active grants, each with its address, types or items, access, operations, copy mode, and fields and expiry when set, plus the names of its owner-only permissions. Values are what the grant really allows. Error: `AccountUnavailable`.

#### Scenario: Own grants only
- **WHEN** an item is shared with two audiences and one of them calls
- **THEN** nothing about the other appears

#### Scenario: Defaults applied
- **WHEN** a write grant has no `operations` and no `copy`
- **THEN** it is listed with `update` and `cached`

### Requirement: Inactive access does not appear
Expired grants, grants and permissions removed by disconnecting, and imported ones waiting for the owner's confirmation SHALL NOT appear.

#### Scenario: After disconnecting
- **WHEN** the owner disconnected the service
- **THEN** the lists of grants and permissions are empty, without an error
