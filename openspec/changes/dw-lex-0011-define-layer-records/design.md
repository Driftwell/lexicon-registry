# Design

## Context

- `lexicons/` holds the only hand-written types; `layer.defs` has `itemRef`. `entity://` rules, `isItemUri` and `recordCid` exist (DW-LEX-0018).
- Lexicon objects are open: the generated validators **accept unknown fields** (checked with `@atproto/lex`: a `patch` beside the declared fields passes). "An outcome with a patch is invalid" therefore cannot be a schema rule.
- The `did` format refuses `did:web:layer.example#entity_layer` (checked).
- `task` is the first type directly under the namespace. `write-consumer.mjs` and the generated `org/example.ts` take names from the NSID, so `import { task }` should work; verify in task 1.
- `docs/reuse.md` already has a row for each new type.

## Goals / Non-Goals

**Goals:** records and rules that DW-LEX-0012, 0019 and 0021 can use unchanged.

**Non-Goals:** layer methods, `requestId` comparison and its character set, the signed summary's encoding and verification, patch handling and field-pointer matching (DW-LEX-0012); connect requests (0019); move (0021); files (0022); publishing (0020). No server code.

## Decisions

### Schemas

All records except the declaration have key `tid`. Every free string and array gets a length limit. Open sets use `knownValues`. Required fields are in **bold**.

| Type | Fields |
| --- | --- |
| `layer.declaration` (`literal:self`) | **`keys`** (1–1000 of `#key`: **`key`**, **`validFrom`**, `validUntil`), **`createdAt`**, `service` (≤2048), `updatedAt` |
| `layer.grant` | **`audience`** (did), **`access`** (`read`, `suggest`, `write`), **`createdAt`**, `items` (1–1000 `uri` strings), `collections` (1–100 nsid), `operations` (`create`, `update`, `delete`, `share`), `fields` (≤100), `copy` (`live`, `cached`, `delivered`), `expiresAt` |
| `layer.change` | **`item`** (uri), **`author`** (did), **`operation`**, **`requestId`** (1–128), **`createdAt`**, `baseCid`, `resultCid`, `changedFields`, `grantUri` (uri), `grant` (`layer.defs#proposedGrant`), `sig` (`layer.defs#signature`) |
| `layer.suggestion` | **`requester`** (did), **`requestId`**, **`operation`**, **`createdAt`**, **`status`** (union of `#pending` and `#outcome`), `item`, `collection`, `baseCid`, `resultCid` |
| `#pending` | `patch` (string, ≤1 MiB), `record` (unknown), `message` (≤3000, 300 graphemes), `grant` (`proposedGrant`), `sig` |
| `#outcome` | **`state`** (`accepted`, `rejected`, `stale`), **`decidedAt`**, `grant` (`proposedGrant`) |
| `layer.publication` | **`draft`** (uri), **`record`** (`com.atproto.repo.strongRef`), **`createdAt`** |
| `task` | **`title`** (300 graphemes), **`createdAt`**, `status` (`open`, `done`), `description` (3000 graphemes), `file` (blob, any type) |
| `layer.defs#proposedGrant` | **`audience`** (did), **`access`** (const `read`), `copy`, `expiresAt` |
| `layer.defs#signature` | **`key`** (did:key string), **`value`** (base64url string) |

### Choices the task leaves open

- **Common suggestion fields on `main`, content only in `#pending`.** Deciding a suggestion replaces `status` and keeps the rest. Alternative, two whole forms in a union, repeats every field. The union stays open, as `conventions.md` asks; the check refuses an unknown form.
- **`stale` covers a deleted item** (`getRequest` in DW-LEX-0012 has these states). The outcome has no free-text reason, which could quote content and is not in the task's list; 0012 can add an optional field.
- **`create`:** `collection` stays in the outcome, because a refused create has no `item`; `item` is set when known. History needs no `collection`: the item address holds it.
- **`proposedGrant` is defined here**, because a pending and a decided `share` hold it. DW-LEX-0012 reuses it. History keeps it exactly as sent (a missing `copy` stays missing), so the signed summary can be rebuilt.
- **The protected list holds every record under `layer`**, also the public `editor` and `declaration`. Simplest rule, and it only refuses access. Built from the generated `$type` constants, so `set-namespace` keeps it right.
- **`task` requires `createdAt`** besides `title`; `status` is optional and a missing one means `open`.
- **Times** in rules: a key is valid in `[validFrom, validUntil)`; a grant is expired when `now >= expiresAt`.

### Rule functions (`packages/lexicons/src/layer-records.ts`, exported from the index)

- `readDeclaration(record | undefined)` → `{result: 'layer', service, did, serviceId}`, `{result: 'no-layer'}` or `{result: 'invalid'}`. `undefined` means the PDS said there is no record; a failed fetch is not that.
- `findDeclaredKey(declaration, key, at)` → the key entry or `undefined`.
- `checkGrant(grant, owner)` → `valid`, `malformed`, `target`, `create-without-collections`, `layer-type` or `other-owner`.
- `grantTerms(grant, owner, now)` → `{access, operations, copy, fields}`; `access: 'none'` and no operations unless `checkGrant` is `valid`, not expired and the access known. One safe entry point, so a server cannot forget a check.
- `PROTECTED_TYPES` (frozen) and `isProtectedType`.
- `isHistoryRecord`, `isSuggestion`, `isPublication`: schema, then a **closed list of field names** at every level (`$type` allowed), then the shape of the operation (for example `delete` has `baseCid` and no `resultCid`; an outcome has no `patch`, `record`, `message` or `sig`; a `create` or `update` has `resultCid`).

A closed list, not a ban of three names, because these records may keep no field value under any name.

### Vectors

`scripts/vectors/layer-records.mjs` writes `declaration.json`, `grant.json`, `records.json` (history, suggestions, links) into `vectors/layer-records/`, with fixed keys and times and CIDs computed with the libraries directly, as the other generators do. Declaration cases include finding the ended key. The signatures in them show the shape only; signed-summary vectors belong to DW-LEX-0012.

### Release

`0.5.0` with `pnpm run release`, after the changelog entry.

## Risks / Trade-offs

- [A reader that uses only the generated validator accepts content in an outcome] → each description says to use the check; vectors show it for other implementations.
- [The closed field list refuses a record that a later version extends with an optional field] → accepted for privacy; the rules say so, and a later release extends the list with the type.
- [`fields` matching is documented but has no function yet] → DW-LEX-0012 handles patches, where it is applied.
