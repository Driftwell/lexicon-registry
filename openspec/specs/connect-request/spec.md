# connect-request Specification

## Purpose

Lets any service ask the owner of any layer server for access to private data, with a signed request that the layer can check without trusting the sender.

## Requirements

### Requirement: The page is found from the declaration
A service SHALL take the page from the person's declaration: the HTTPS endpoint of its `service` in that DID document, plus `/connect`. With no declaration or no `service` it MUST make no request, tell the person that they need a layer first, and use no remembered address.

#### Scenario: Only a layer gives an address
- **WHEN** the page is looked up for a declaration with `service`, one without it, and no declaration
- **THEN** only the first gives an address and an audience

#### Scenario: Unusable endpoint
- **WHEN** the DID document is of another DID, lacks the service, or its endpoint is not HTTPS
- **THEN** the result is invalid and there is no address

### Requirement: The request is a signed token
The request SHALL be a compact JWT in the parameter `request`, with `typ` `connect-request+jwt`, signed `ES256K` or `ES256` with the `#atproto` key of the issuer's DID document. It SHALL carry `iss`, `aud`, `sub`, `iat`, `exp`, `jti`, `returnUri`, `state`, `types` and `methods`, and be at most 8,000 characters.

#### Scenario: Valid request
- **WHEN** a request made with either algorithm is checked by the layer named, for the signed-in person named
- **THEN** it is accepted

#### Scenario: API token
- **WHEN** a service authentication token is given as a connect request
- **THEN** it is refused for its type

#### Scenario: Maker refuses
- **WHEN** a service asks to make a request that breaks a rule or a limit
- **THEN** no token is made

### Requirement: Each entry asks for one bounded thing
An entry of `types` SHALL hold `type`, `access`, `operations` (not for `read`), `copy` and `reason`; at most 20 entries. `share` and `delete` SHALL each be in an entry of their own. An entry of `methods` SHALL hold `name` and `reason`. Unknown fields or values in an entry SHALL refuse the whole request.

#### Scenario: Mixed operations
- **WHEN** one entry lists `update` and `delete`, or a `share` entry has access `suggest`
- **THEN** the request is refused

#### Scenario: Unknown field
- **WHEN** an entry has a field such as `items` or `fields`
- **THEN** the request is refused

#### Scenario: Limits
- **WHEN** a reason has more than 300 characters, `state` more than 512, or `types` more than 20 entries
- **THEN** the request is refused

### Requirement: The layer's own types cannot be asked for
The check SHALL refuse a request that names a protected type of the layer, in any case of its letters. Any other type may be asked for.

#### Scenario: Protected type
- **WHEN** a request asks for the grant type
- **THEN** it is refused

#### Scenario: Another type of the namespace
- **WHEN** a request asks for the vouch ignore type
- **THEN** it is accepted

### Requirement: Owner-only permissions are separate choices
The permissions SHALL be `inboxRead`, `inboxManage` and `inboxDelete`, each approved or refused on its own. A permission the layer does not know SHALL be reported apart, never approved and never treated as another one.

#### Scenario: Unknown permission
- **WHEN** a request asks for `inboxRead` and an unknown permission
- **THEN** only `inboxRead` can be approved and the other is reported as unknown

### Requirement: The layer checks who asks and for whom
The check SHALL refuse, with a distinct reason, a bad signature, a wrong audience, a lifetime over 10 minutes, an expired or not yet valid request, a `sub` other than the signed-in owner, and a reused ID. It SHALL make no network calls, and SHALL record an ID only for a request that passes all other checks.

#### Scenario: Changed return address
- **WHEN** `returnUri` is changed after signing
- **THEN** the request is refused for its signature

#### Scenario: Wrong person
- **WHEN** another owner is signed in
- **THEN** the request is refused and its ID is not used up

#### Scenario: Used twice
- **WHEN** an accepted request is checked again
- **THEN** it is refused as replayed

### Requirement: The return address belongs to the service
`returnUri` SHALL use HTTPS and have exactly the host and port of an endpoint in the service's DID document.

#### Scenario: Look-alike host or other port
- **WHEN** a correctly signed request returns to a look-alike host, a subdomain, another port or an `http:` address
- **THEN** it is refused for the return address

### Requirement: No redirect to an unproven address
When a check of signature, audience or return address fails, or an earlier one, the layer SHALL show the error and MUST NOT redirect. The check SHALL give a return address only when those passed.

#### Scenario: Wrong audience
- **WHEN** the audience is another layer
- **THEN** the refusal carries no return address

#### Scenario: Expired
- **WHEN** a request with a good signature, audience and return address has expired
- **THEN** the refusal carries the return address and `state`

### Requirement: Vectors cover every refusal
The package SHALL ship vectors with a valid request and one for each failed check, including an API token, a changed `returnUri`, a look-alike host, another port, the wrong person, a protected type and an unknown permission.

#### Scenario: Run the vectors
- **WHEN** the check runs every vector
- **THEN** each gives its expected result
