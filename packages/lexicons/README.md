# @driftwell/lexicons

The shared types of Jaima: TypeScript types, validators, type names, rule functions, the Lexicon JSON and test vectors. `@driftwell/lexicons` is a working name. The package is ES modules only, needs Node.js 22.18 or later, and is not on npm: install it from a commit of its public repository. It is licensed under Apache-2.0 (`LICENSE`); the third-party Lexicons that some of its code is made from keep their own licenses ([`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md)).

**The type names use a placeholder namespace until the project has a domain. Changing the namespace breaks consumers, and any records already written with the old names.** So take names from the package, as below, and never write the namespace in your code.

## Install

Find the current commit of `main`:

```sh
git ls-remote https://github.com/Driftwell/lexicon-registry main
```

Install from that commit, with its full hash:

```sh
pnpm add "github:Driftwell/lexicon-registry#<commit>&path:/packages/lexicons"
```

The built files are in the repository, so nothing is built on your side. This form needs pnpm; it was tried with pnpm 10.

## Update

Find the current commit and run `pnpm add` again with it. Read [`CHANGELOG.md`](https://github.com/Driftwell/lexicon-registry/blob/main/CHANGELOG.md) first: versions are `0.x`, and a change that can break you has a `Breaking:` line and raises the middle number.

## Compiler settings

Use `"module": "nodenext"`. To import the JSON files, add `"resolveJsonModule": true`.

The type declarations of the `@atproto` packages need the DOM types. Set one of these, or type checking fails inside those packages:

- `"lib": ["esnext", "dom", "dom.iterable"]`
- `"skipLibCheck": true`

## Validate a record

Our types are exported by group and name: `license.statement`, `license.copy`, `content.origin`, `content.images`, `content.addressProof`, `layer.editor`, `layer.declaration`, `layer.grant`, `layer.change`, `layer.suggestion`, `layer.publication`, `layer.receivedCopy`, `layer.deletedMarker`, `layer.notice`, `layer.senderDecision`, `layer.senderRule`, `task`, `vouch.person`, `vouch.accept`, `vouch.ignore`, `message`, `mail.sent` and `mail.state`. Each gives the validator, the type name (`$type`) and the type (`Main`). The service listing is `registry.service`. The queries of the registry are under `registry`, those of vouches under `vouch`, and the methods of a layer under `layer` (see below).

```ts
import { license } from '@driftwell/lexicons';

const record: unknown = {
  $type: license.statement.$type,
  subject: {
    uri: 'at://did:plc:ana/site.standard.document/3lab2c',
    cid: 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4',
  },
  license: 'CC-BY-4.0',
  createdAt: '2026-12-25T10:00:00Z',
};

const result = license.statement.$safeParse(record);
if (!result.success) throw new Error(result.reason.message);

const statement: license.statement.Main = result.value;
console.log(statement.license);
```

A record with blobs or links that you read as plain JSON (`{"$type": "blob", ...}`, `{"$link": "..."}`) has to be converted with `jsonToLex` from `@atproto/lex` before you validate it. Add `@atproto/lex` to your project at the version that this package's `package.json` names.

The types of others that ours build on are exported under their full names: `com.atproto.repo.strongRef`, `at.markpub`, `site.standard` and `community.lexicon.app`.

## Use a rule function

Rules that a schema cannot hold are functions. They take data and return a result, make no network calls and store no keys.

| Function | Answers |
| --- | --- |
| `isLicenseValue` | Is this an allowed `license`? |
| `statementCounts` | Is the license statement in the account of its subject? |
| `appliesToVersion` | Does a statement or origin tag name the version shown? |
| `readOrigin` | What does an origin tag state? |
| `isArticleModified` | Does a copy differ from the original? |
| `matchImages` | Which images of a Markdown body have which item? |
| `isHomepageUrl` | May an app link to this editor homepage? |
| `isEditorResultConsistent` | Does the content of a registry's editor result agree with its status? |
| `checkServiceRecord` | Does a service listing follow the rules? If not, why? |
| `isServiceResultConsistent` | Does the content of a registry's service result agree with its status and records? |
| `checkVouch` | Is a vouch valid at a time, with these acceptances? If not, why? |
| `vouchExpiryLimit` | What is the latest `expiresAt` of a vouch made at this time? |
| `readDeclaration` | Does a declaration name a layer, no layer, or is it invalid? |
| `findDeclaredKey` | Was this layer key declared and valid at a time? |
| `checkGrant` | Does a grant follow the rules? If not, why? |
| `grantTerms` | What does a grant allow at a time? |
| `isProtectedType` | Is this a layer type that no grant or request may name? The list is `PROTECTED_TYPES` |
| `isHistoryRecord`, `isSuggestion`, `isPublication` | Is this record well formed, with no content where none may be? |
| `checkChangeRequest`, `isRequestId` | Does a change request have the form of its operation? |
| `compareRequests` | Is a request with a used `requestId` the same request? |
| `writePatch`, `readPatch`, `applyPatch` | The JSON Patch of a change request, as text, and its result |
| `patchAllowedByFields` | Does a patch change only the fields that a grant covers? |
| `readCurrentCid` | What is the current CID in a `StaleBase` error? |
| `changeSummary`, `changeSummaryFromHistory`, `changeSummaryBytes`, `signChange`, `verifyChange` | The signed summary of a change request, and its check from history. You pass in the signing key |
| `checkMoveRequest`, `checkMoveToken`, `answerMove`, `findMoveSource`, `readMoveAnswer` and the other move functions | A planned move between two layer servers (see below) |
| `findConnectPage`, `createConnectRequest`, `checkConnectRequest`, `readConnectResponse` and the other connect functions | A service's request for access, and a layer's checks of it (see below) |
| `isProofAddress`, `readAddressProof`, `signAddressProof`, `checkAddressProof` | Address proofs. You pass in the signing key, or the list of accepted public keys |

```ts
import { appliesToVersion, isLicenseValue, statementCounts } from '@driftwell/lexicons';

const shown = {
  uri: 'at://did:plc:ana/site.standard.document/3lab2c',
  cid: 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4',
};
const statementUri = 'at://did:plc:ana/net.sample.statement/3lab2c';
const statement = { subject: shown, license: 'MIT' };

const applies =
  isLicenseValue(statement.license) &&
  statementCounts(statementUri, statement) &&
  appliesToVersion(statement, shown);
if (!applies) throw new Error('the statement does not apply');
```

The rules and formats behind them are in [`docs/`](https://github.com/Driftwell/lexicon-registry/tree/main/docs).

## Call an editor registry

`registry.searchEditors`, `registry.getEditors` and `registry.listEditorVersions` are public queries without authentication. Each gives the method (`main`), its name (`$lxm`) and the schemas `$params` and `$output`. The result that the first two share is `registry.defs.editorResult`. Give `main` to the `Client` of `@atproto/lex`:

```js
const client = new Client({ service: registryUrl });
const { body } = await client.xrpc(registry.getEditors.main, { params: { uris: [address] } });
```

The schema cannot refuse a result whose content does not agree with its status, such as a hidden editor with a name, so check each result with `isEditorResultConsistent` too:

```ts
import { isEditorResultConsistent, registry } from '@driftwell/lexicons';

const answer: unknown = {
  editors: [
    { uri: 'at://did:plc:ana/net.sample.editor/3lab2c', status: 'hidden', reason: 'spam' },
  ],
};

const result = registry.getEditors.$output.schema.safeParse(answer);
if (!result.success) throw new Error(result.reason.message);

const editors = result.value.editors.filter(isEditorResultConsistent);
console.log(editors.map((editor) => editor.status));
```

`active` means valid and not hidden, not reviewed, and apps SHOULD say so. Check the hash of a bundle yourself. The other rules for callers are in [`docs/registry-queries.md`](https://github.com/Driftwell/lexicon-registry/blob/main/docs/registry-queries.md).

## Service listings

`registry.service` is a public record by which an operator lists a service. It points to a `community.lexicon.app.profile` or `entry` record of the same account, exported as `community.lexicon.app`. It is only the operator's claim: before you show it, check it with `checkServiceRecord` and check one proof of the website, as in [`docs/service-listing.md`](https://github.com/Driftwell/lexicon-registry/blob/main/docs/service-listing.md). The package checks no proof.

`registry.searchServices` and `registry.getServices` are public queries without authentication. Check each result with `isServiceResultConsistent` too. A listing is not a review, and apps SHOULD say so.

```ts
import {
  checkServiceRecord,
  community,
  isServiceResultConsistent,
  registry,
} from '@driftwell/lexicons';

const account = 'did:plc:abcdefghijklmnopqrstuvwx';
const record = {
  $type: registry.service.$type,
  app: `at://${account}/${community.lexicon.app.profile.$type}/self`,
  kind: 'blog',
  url: 'https://blog.example/',
  createdAt: '2026-12-24T10:00:00Z',
};
const check = checkServiceRecord(record, account);
if (check !== 'valid') throw new Error(check);

const answer: unknown = {
  services: [{ uri: `at://${account}/${registry.service.$type}/3lab2c`, status: 'not-found' }],
};
const result = registry.getServices.$output.schema.safeParse(answer);
if (!result.success) throw new Error(result.reason.message);
console.log(result.value.services.filter(isServiceResultConsistent).map((one) => one.status));
```

## Vouches

`vouch.person` is a public record in the account of the voucher, and `vouch.accept` its acceptance in the account of the person vouched for. A vouch counts only if `checkVouch` answers `valid`. Validate both records and compute the CID of the vouch with `recordCid` first: the function does neither. `vouch.ignore` is a private item and MUST NOT be written to a public repository.

```ts
import { checkVouch, recordCid, vouch, vouchExpiryLimit } from '@driftwell/lexicons';

const createdAt = '2026-12-23T10:00:00Z';
const record = vouch.person.$parse({
  $type: vouch.person.$type,
  subject: 'did:plc:ben',
  basis: 'in-person',
  createdAt,
  expiresAt: vouchExpiryLimit(createdAt),
});
const found = {
  uri: `at://did:plc:ana/${vouch.person.$type}/3lab2c2222222`,
  cid: await recordCid(record),
  record,
};
const acceptance = {
  uri: `at://did:plc:ben/${vouch.accept.$type}/3lab2c3333333`,
  record: vouch.accept.$parse({
    $type: vouch.accept.$type,
    vouch: { uri: found.uri, cid: found.cid },
    createdAt,
  }),
};

const result = checkVouch(found, [acceptance], new Date('2027-01-01T00:00:00Z'));
if (result !== 'valid') throw new Error(result);
```

`vouch.getCounts` is public. `vouch.getPaths` needs service authentication, and only the viewer, or an app acting for them, may call it. Both answer `TemporarilyUnavailable` while the service builds its index. Never show that, or any other failed call, as zero or "no vouches":

```ts
import { Client } from '@atproto/lex';
import { vouch } from '@driftwell/lexicons';

export async function vouchCount(service: string, account: 'did:plc:ben'): Promise<string> {
  const client = new Client({ service });
  const result = await client.xrpcSafe(vouch.getCounts.main, { params: { accounts: [account] } });
  if (!result.success) return 'Vouches cannot be loaded now';
  return String(result.body.counts[0]?.count ?? 'Vouches cannot be loaded now');
}
```

The rules are in [`docs/vouches.md`](https://github.com/Driftwell/lexicon-registry/blob/main/docs/vouches.md).

## Private item addresses and CIDs

A private item has the address `entity://<owner DID>/<type>/<key>`. `parseEntityUri`, `formatEntityUri` and `isEntityUri` read and write it, and refuse every other spelling. Compare two addresses as text. `recordCid` gives the CID of a record, which names one version of it. None of them uses the network.

`layer.defs.itemRef` is a reference to one version of a private or public item. Its schema accepts any URI, so check the `uri` with `isItemUri` too. A public record must never carry an `entity://` address.

```ts
import { formatEntityUri, isItemUri, layer, parseEntityUri, recordCid } from '@driftwell/lexicons';

const address = 'entity://did:plc:ana/net.sample.task/3lab2c';
const { did, type, key } = parseEntityUri(address);
if (formatEntityUri({ did, type, key }) !== address) throw new Error('another spelling');

const cid = await recordCid({ $type: type, title: 'Water the plants' });
const reference = layer.defs.itemRef.safeParse({ uri: address, cid });
if (!reference.success || !isItemUri(reference.value.uri)) throw new Error('no item reference');
```

The rules are in [`docs/entity-uri.md`](https://github.com/Driftwell/lexicon-registry/blob/main/docs/entity-uri.md).

## Layer records

`layer.declaration` is public. `layer.grant`, `layer.change`, `layer.suggestion`, `layer.publication` and `task` are private items and MUST NOT be written to a public repository. Read a declaration with `readDeclaration`, and take what a grant allows from `grantTerms`, not from its fields. The schemas accept unknown fields, so check history, suggestions and draft links with their functions, which refuse content.

```ts
import { grantTerms, isHistoryRecord, layer, readDeclaration, task } from '@driftwell/lexicons';

// No declaration: contact no layer server.
if (readDeclaration(undefined).result !== 'no-layer') throw new Error('no layer expected');

const item = `entity://did:plc:ana/${task.$type}/3lab2c`;
const grant = {
  $type: layer.grant.$type,
  audience: 'did:plc:ben',
  items: [item],
  access: 'write',
  fields: ['/status'],
  createdAt: '2026-12-23T10:05:00Z',
};
const terms = grantTerms(grant, 'did:plc:ana', new Date('2027-01-01T00:00:00Z'));
if (terms.access !== 'write' || terms.operations.join() !== 'update') throw new Error('terms');

const change = {
  $type: layer.change.$type,
  item,
  author: 'did:plc:ben',
  operation: 'delete',
  requestId: '01JFTB3K5D',
  baseCid: 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4',
  createdAt: '2026-12-23T10:06:00Z',
};
if (!isHistoryRecord(change)) throw new Error('not a history record');
if (isHistoryRecord({ ...change, record: { title: 'x' } })) throw new Error('content in history');
```

The rules are in [`docs/layer-records.md`](https://github.com/Driftwell/lexicon-registry/blob/main/docs/layer-records.md).

## Layer methods

`layer.getItem`, `layer.listShared`, `layer.getRequest` and `layer.listGrants` are queries and `layer.requestChange` is a procedure. All need service authentication and name the owner in the `owner` parameter. A `patch` is JSON Patch as text. To sign a request, compute the CID that the record will have:

```ts
import { P256Keypair } from '@atproto/crypto';
import {
  applyPatch,
  changeSummary,
  checkChangeRequest,
  readPatch,
  recordCid,
  signChange,
  task,
  verifyChange,
  writePatch,
} from '@driftwell/lexicons';

const owner = 'did:plc:ana';
const record = { $type: task.$type, title: 'Book the venue', createdAt: '2026-12-23T10:00:00Z' };
const patch = writePatch([{ op: 'add', path: '/status', value: 'done' }]);
const request = {
  requestId: '01JFTB3K5D',
  operation: 'update',
  item: `entity://${owner}/${task.$type}/3lab2c`,
  baseCid: await recordCid(record),
  resultCid: await recordCid(applyPatch(record, readPatch(patch))),
};

const keypair = await P256Keypair.create();
const summary = changeSummary(owner, request);
const sig = await signChange(summary, keypair);
if (checkChangeRequest({ ...request, patch, sig }) !== 'valid') throw new Error('malformed');
if (!(await verifyChange(summary, sig))) throw new Error('bad signature');
```

Send it with the `Client` of `@atproto/lex`, with the service token in the headers:

```js
const result = await client.xrpcSafe(layer.requestChange.main, { params: { owner }, body, headers });
if (!result.success) {
  // For StaleBase. Without a CID, read the item with layer.getItem.
  const current = readCurrentCid(result);
}
```

The rules are in [`docs/layer-methods.md`](https://github.com/Driftwell/lexicon-registry/blob/main/docs/layer-methods.md).

## Files of private items

`layer.getFile` and `layer.uploadFile` read and upload the files of private items, with service authentication. The bytes go unchanged both ways: pass a `Uint8Array` as the body of an upload, with its content type as `encoding`. Put the returned `blob` into the record unchanged, with `layer.requestChange`, before `expiresAt`. Check that the bytes of a download match the CID:

```ts
import { checkNewFiles, fileCid, normalizeFileType } from '@driftwell/lexicons';

const bytes = new TextEncoder().encode('notes of the meeting');
const file = {
  cid: await fileCid(bytes),
  mimeType: normalizeFileType('text/plain; charset=utf-8') ?? '',
  size: bytes.length,
};
const blob = { $type: 'blob', ref: { $link: file.cid }, mimeType: file.mimeType, size: file.size };

// The layer: the caller holds the file, so the change may add it.
const result = checkNewFiles({ next: { file: blob }, isPublic: false, usable: [file] });
if (result !== 'valid') throw new Error(result);
```

A layer server also uses `allowsUpload`, `checkUploadSize`, `fitsUploadLimit`, `holdExpiry`, `fileResponseHeaders` and `FILE_LIMITS`. The rules are in [`docs/files.md`](https://github.com/Driftwell/lexicon-registry/blob/main/docs/files.md).

## Planned moves

`layer.confirmMove` is the procedure by which the new layer server of a planned move asks the old one. The new server uses `findMoveSource`, `readMoveAnswer` and `takeOverDeclaration`, and needs the OAuth scope `MOVE_SCOPE`. The old server uses `checkMoveToken`, `checkMoveRequest`, `answerMove`, `cancelMove`, `renewDeclaration` and `acceptsChangesDuringMove`. Only `open: true` allows a planned move. Never log the `moveId`.

```ts
import {
  answerMove,
  createMoveId,
  layer,
  readMoveAnswer,
  recordCid,
  type StoredMove,
} from '@driftwell/lexicons';

const service = 'did:web:old.example#entity_layer';
const declaration = {
  $type: layer.declaration.$type,
  service,
  keys: [{ key: 'did:key:zExample', validFrom: '2026-01-01T00:00:00Z' }],
  createdAt: '2026-01-01T00:00:00Z',
};
const move: StoredMove = {
  moveId: createMoveId(),
  manifestCid: await recordCid({ items: [] }),
  state: 'open',
  changed: false,
};

const { answer, hold } = answerMove({
  request: {
    moveId: move.moveId,
    manifestCid: await recordCid({ items: [] }),
    newService: 'did:web:new.example#entity_layer',
  },
  moves: [move],
  declaration: { record: declaration, cid: await recordCid(declaration) },
  service,
  now: new Date(),
});
// The old server stores the hold before it sends the answer.
if (hold) move.hold = hold;
if (!readMoveAnswer(answer).open) throw new Error('not confirmed');
if (readMoveAnswer(undefined).open) throw new Error('no answer allows nothing');
```

The rules are in [`docs/move.md`](https://github.com/Driftwell/lexicon-registry/blob/main/docs/move.md).

## Signed copies and notices

`layer.getSignedCopy` gives a recipient a copy of an item, signed with the owner's layer key. A layer makes it with `signCopy`; `checkSignedCopy` and `verifySignedCopy` check it. A recipient keeps it in a bundle (`layer.copyBundle`) with the owner's declaration, its repository proof and identity data, which `verifyCopyBundle` checks offline: `account-not-checked` means that the identity data is missing, and `earlier` that the account key was replaced later.

`layer.notify` tells a recipient's layer about an item, without content. The sender's server uses `findNoticeTarget` before every try and signs with a token of the sender's account (`NOTICE_SCOPE`). The receiver uses `checkNoticeRequest` and `checkNoticeToken`, and ignores repeats of a `noticeId`.

```ts
import { P256Keypair } from '@atproto/crypto';
import { layer, signCopy, verifySignedCopy } from '@driftwell/lexicons';

const keypair = await P256Keypair.create();
const declaration = {
  $type: layer.declaration.$type,
  keys: [{ key: keypair.did(), validFrom: '2026-01-01T00:00:00Z' }],
  createdAt: '2026-01-01T00:00:00Z',
};

const copy = await signCopy(
  {
    owner: 'did:plc:ana',
    recipient: 'did:plc:ben',
    uri: 'entity://did:plc:ana/net.sample.message/3lab7x',
    record: { $type: 'net.sample.message', text: 'It is booked.' },
  },
  keypair,
);
const check = await verifySignedCopy(copy, declaration);
if (!check.valid) throw new Error(check.reason);
```

The rules, the limits of what a copy proves and the bundle file format are in [`docs/signed-copies.md`](https://github.com/Driftwell/lexicon-registry/blob/main/docs/signed-copies.md).

## Mail records

`message` is a message, `mail.sent` the sender's send record and `mail.state` what a recipient did with a message. Whoever writes them checks them with `checkMessage`, `checkSendRecord` and `checkMessageState`; `latestStates` picks the state that counts. `checkMessage` refuses unknown fields, such as `bcc`, which a reader ignores. A send record names Bcc recipients: it and the states are never shared (`NEVER_SHARED_TYPES`, and `checkChangeRequest` answers `never-shared`). The limits are in `MAIL_LIMITS`.

```ts
import { checkMessage, message } from '@driftwell/lexicons';

const draft = {
  $type: message.$type,
  to: ['did:plc:ben'],
  text: 'It is booked.',
  createdAt: '2026-12-25T10:00:00Z',
};
if (checkMessage(draft) !== 'valid') throw new Error('not a message');
if (checkMessage({ ...draft, bcc: [] }) !== 'unknown-field') throw new Error('bcc was accepted');
```

The rules are in [`docs/mail-records.md`](https://github.com/Driftwell/lexicon-registry/blob/main/docs/mail-records.md).

## The inbox

The owner-only methods of a mail app are queries `layer.listNotices`, `layer.listReceivedCopies`, `layer.getReceivedCopy`, `layer.listSenders` and `layer.getSenderRule` (permission `inboxRead`), and procedures `layer.setSender`, `layer.setSenderRule` (`inboxManage`) and `layer.deleteReceivedCopy` (`inboxDelete`, final). The app asks for the permissions on `/connect`, and for access to the record types that it shows. It calls with service authentication and names the owner in the `owner` parameter. Check a copy that you read with `verifyCopyBundle`.

A layer server uses `INBOX_METHODS`, `inboxTypes`, `isReceivedCopyUri`, `placeNotice`, `isListedRequest` and `COPY_SCOPE`, and checks its records with `isInboxNotice` and `isDeletedMarker`:

```ts
import { INBOX_METHODS, inboxTypes, layer, message, placeNotice } from '@driftwell/lexicons';

const owner = 'did:plc:ben';
const grant = {
  $type: layer.grant.$type,
  audience: 'did:web:mail.example',
  collections: [message.$type],
  access: 'read',
  createdAt: '2026-12-23T10:00:00Z',
};

if (INBOX_METHODS[layer.deleteReceivedCopy.$lxm] !== 'inboxDelete') throw new Error('permission');
if (!inboxTypes([grant], owner, new Date()).includes(message.$type)) throw new Error('types');
// A stranger goes to requests, also when vouched for, until the owner turns the rule on.
if (placeNotice({ ruleOn: false, vouched: true }) !== 'requests') throw new Error('placement');
```

The rules are in [`docs/inbox.md`](https://github.com/Driftwell/lexicon-registry/blob/main/docs/inbox.md).

## Connect requests

A service asks for access to private data by sending the person to their layer's `/connect` page with a signed request. The service uses `findConnectPage`, `createConnectRequest`, `connectUrl` and `readConnectResponse`; the layer uses `readConnectIssuer`, `checkConnectRequest` and `buildConnectResponse`. You pass in the DID documents and a store of used IDs.

```ts
import { P256Keypair } from '@atproto/crypto';
import {
  checkConnectRequest,
  createConnectRequest,
  readConnectIssuer,
  task,
} from '@driftwell/lexicons';

const keypair = await P256Keypair.create();
const service = 'did:web:tasks.example';
const audience = 'did:web:layer.example#entity_layer';
const owner = 'did:plc:ana';

const token = await createConnectRequest(
  {
    issuer: service,
    audience,
    subject: owner,
    returnUri: 'https://tasks.example/connected',
    state: crypto.randomUUID(),
    types: [{ type: task.$type, access: 'read', copy: 'cached', reason: 'To show your tasks' }],
  },
  keypair,
);

// The layer resolves the DID that readConnectIssuer gives.
if (readConnectIssuer(token) !== service) throw new Error('another issuer');
const didDocument = {
  id: service,
  verificationMethod: [
    {
      id: `${service}#atproto`,
      type: 'Multikey',
      publicKeyMultibase: keypair.did().slice('did:key:'.length),
    },
  ],
  service: [{ id: '#tasks', serviceEndpoint: 'https://tasks.example' }],
};
const used = new Set<string>();
const result = await checkConnectRequest({
  token,
  didDocument,
  audience,
  owner,
  now: new Date(),
  remember: (iss, jti) => {
    const id = `${iss} ${jti}`;
    if (used.has(id)) return false;
    used.add(id);
    return true;
  },
});
if (!result.valid) throw new Error(result.reason);
```

The rules are in [`docs/connect.md`](https://github.com/Driftwell/lexicon-registry/blob/main/docs/connect.md).

## Lexicons and test vectors

The package holds the Lexicon JSON of our types, in the path of each type name, and test vectors that any implementation can run. Import either by package path, where `<namespace folders>` is the namespace with `/` for `.`:

```text
@driftwell/lexicons/lexicons/<namespace folders>/license/statement.json
@driftwell/lexicons/vectors/address-proof/cases.json
@driftwell/lexicons/vectors/change-requests/patch.json
@driftwell/lexicons/vectors/change-requests/requests.json
@driftwell/lexicons/vectors/change-requests/summaries.json
@driftwell/lexicons/vectors/cid/cases.json
@driftwell/lexicons/vectors/connect/cases.json
@driftwell/lexicons/vectors/entity-uri/cases.json
@driftwell/lexicons/vectors/entity-uri/item-uri.json
@driftwell/lexicons/vectors/inbox/cases.json
@driftwell/lexicons/vectors/inbox/received-copy.json
@driftwell/lexicons/vectors/layer-records/declaration.json
@driftwell/lexicons/vectors/layer-records/grant.json
@driftwell/lexicons/vectors/layer-records/records.json
@driftwell/lexicons/vectors/mail/cases.json
@driftwell/lexicons/vectors/move/auth.json
@driftwell/lexicons/vectors/move/requests.json
@driftwell/lexicons/vectors/move/state.json
@driftwell/lexicons/vectors/notify/cases.json
@driftwell/lexicons/vectors/registry-editors/cases.json
@driftwell/lexicons/vectors/registry-services/cases.json
@driftwell/lexicons/vectors/signed-copy/bundles.json
@driftwell/lexicons/vectors/signed-copy/cases.json
@driftwell/lexicons/vectors/vouch/cases.json
```

```js
import cases from '@driftwell/lexicons/vectors/address-proof/cases.json' with { type: 'json' };
```

## Drafts

The images object, `content.images`, is a **draft**. Its final form depends on tests with real readers, so it may change.
