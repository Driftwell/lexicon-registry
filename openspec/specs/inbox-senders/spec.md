# inbox-senders Specification

## Purpose

Holds the owner's decisions about senders and the rules that put what arrives in the inbox or in the requests list.

## Requirements

### Requirement: The layer places each notice
The layer SHALL put a notice in the inbox when the sender is accepted, or has no decision while the sender rule is on and the sender is vouched for. Otherwise it goes to requests, except that nothing is stored from a blocked sender. A decision overrides the rule.

#### Scenario: Rule and vouch
- **WHEN** the rule is on and a person the owner vouched for has vouched for the sender
- **THEN** the notice is in the inbox

#### Scenario: Rule off
- **WHEN** the same sender writes while the rule is off
- **THEN** the notice is in requests

#### Scenario: Declined sender is vouched for
- **WHEN** the rule is on and a declined, vouched sender writes
- **THEN** the notice is in requests

### Requirement: Sharing makes a sender known
When the owner first sends or shares an item with an account that has no decision, the layer SHALL record it as `accepted`, and then move and fetch what waited, as on any accept. It MUST NOT replace a decision, and approving an app on `/connect` MUST NOT record one.

#### Scenario: Reply to a shared message
- **WHEN** the owner sent someone a message and they write back
- **THEN** the notice is in the inbox and they are listed as `accepted`

#### Scenario: Share with a waiting stranger
- **WHEN** the owner shares with a stranger whose notice is in requests
- **THEN** the notice is in the inbox, not in requests, and a stored copy verifies offline

#### Scenario: Blocked before
- **WHEN** the owner shares with a blocked account
- **THEN** it stays blocked

### Requirement: Decisions are listed and set
`listSenders` SHALL page the decisions as DID, decision and time. `setSender` SHALL set one sender to `accepted`, `declined` or `blocked`, replacing the earlier decision. Another value is `InvalidRequest`. A sender MUST NOT learn of a decision.

#### Scenario: Blocked sender
- **WHEN** a blocked sender notifies
- **THEN** the call succeeds as for anyone, and nothing is stored

### Requirement: Declining and blocking dismiss waiting requests
`requests` SHALL NOT list a blocked sender's notices, nor a declined sender's notices received up to the decision. Declining or blocking deletes no stored copy.

#### Scenario: Writes again after a decline
- **WHEN** a declined sender sends a new notice
- **THEN** only the new one is listed in requests

### Requirement: Accepting fetches what waited
On `accepted`, the layer SHALL move that sender's requests notices to the inbox and then fetch and store the waiting copies. Before that, nothing of a stranger's item is stored; an app MAY preview it with `getSignedCopy` on the sender's layer as the owner.

#### Scenario: Accept a stranger
- **WHEN** an app lists a stranger's request and accepts the sender
- **THEN** a stored copy can be read and it verifies offline

#### Scenario: Copy no longer available
- **WHEN** the sender's layer refuses the fetch
- **THEN** the sender is still accepted and no copy is stored

### Requirement: The sender rule is off by default
`getSenderRule` SHALL answer whether people vouched for by a trusted contact are let in, `false` until set. `setSenderRule` SHALL turn it on or off. Changing it moves no notice that already arrived.

#### Scenario: New inbox
- **WHEN** the rule was never set
- **THEN** `enabled` is `false`
