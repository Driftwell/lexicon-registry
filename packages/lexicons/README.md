# @driftwell/lexicons

The shared types of the Entity Layer: TypeScript types, validators, type names, rule functions, the Lexicon JSON and test vectors. `@driftwell/lexicons` is a working name. The package is ES modules only, needs Node.js 22 or later, and is not on npm: install it from a commit of its public repository.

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

Our types are exported by group and name: `license.statement`, `license.copy`, `content.origin`, `content.images`, `content.addressProof`, `layer.editor`, `vouch.person`, `vouch.accept` and `vouch.ignore`. Each gives the validator, the type name (`$type`) and the type (`Main`). The queries of an editor registry are under `registry`, and those of vouches under `vouch` (see below).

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

The types of others that ours build on are exported under their full names: `com.atproto.repo.strongRef`, `at.markpub` and `site.standard`.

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
| `checkVouch` | Is a vouch valid at a time, with these acceptances? If not, why? |
| `vouchExpiryLimit` | What is the latest `expiresAt` of a vouch made at this time? |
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

## Lexicons and test vectors

The package holds the Lexicon JSON of our types, in the path of each type name, and test vectors that any implementation can run. Import either by package path, where `<namespace folders>` is the namespace with `/` for `.`:

```text
@driftwell/lexicons/lexicons/<namespace folders>/license/statement.json
@driftwell/lexicons/vectors/address-proof/cases.json
@driftwell/lexicons/vectors/cid/cases.json
@driftwell/lexicons/vectors/entity-uri/cases.json
@driftwell/lexicons/vectors/entity-uri/item-uri.json
@driftwell/lexicons/vectors/registry-editors/cases.json
@driftwell/lexicons/vectors/vouch/cases.json
```

```js
import cases from '@driftwell/lexicons/vectors/address-proof/cases.json' with { type: 'json' };
```

## Drafts

The images object, `content.images`, is a **draft**. Its final form depends on tests with real readers, so it may change.
