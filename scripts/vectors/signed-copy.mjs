// Vectors of signed copies and of copy bundles. Signs with the libraries
// directly and writes the expected values by hand, so that the package's tests
// compare two paths.
import { P256Keypair, Secp256k1Keypair } from '@atproto/crypto';
import { jsonToLex } from '@atproto/lex';
import { cidForLex, encode } from '@atproto/lex-cbor';
import { BlockMap, getRecords, MemoryBlockstore, MST, signCommit } from '@atproto/repo';
import { createOp, updateAtprotoSigningKeyOp } from '@did-plc/lib';
import { createHash } from 'node:crypto';

// Written in one piece, so that `set-namespace` renames them and signs again.
const DECLARATION = 'org.example.layer.declaration';
const MESSAGE = 'org.example.message';

const OWNER = 'did:plc:ana';
const RECIPIENT = 'did:plc:ben';
const SERVICE = 'did:web:layer.example#entity_layer';
const SINCE = '2026-12-23T10:00:00Z';
const DELIVERED = '2026-12-23T10:06:00Z';
const URI = `entity://${OWNER}/${MESSAGE}/3lab7x`;

/** @param {unknown} value */
const file = (value) => `${JSON.stringify(value, null, 2)}\n`;

/** @param {string} name */
const secret = (name) => createHash('sha256').update(`public test key: ${name}`).digest();

/**
 * A key that anyone can derive from its phrase. For tests only: never accept it.
 *
 * @param {typeof P256Keypair | typeof Secp256k1Keypair} Keypair
 * @param {string} name
 */
const testKey = (Keypair, name) => Keypair.import(secret(name));

/** @param {any} value In its JSON form. */
const lex = (value) => /** @type {any} */ (jsonToLex(value, { strict: true }));

/** @param {any} value */
const cidOf = async (value) => (await cidForLex(lex(value))).toString();

/** The record of the spec example, completed: the spec shortens it. */
const record = {
  $type: MESSAGE,
  to: [RECIPIENT],
  subject: 'Venue',
  text: 'It is booked.',
  createdAt: '2026-12-23T10:05:00Z',
};

/** @param {{ sign(bytes: Uint8Array): Promise<Uint8Array>, did(): string }} keypair */
async function signed(keypair, /** @type {Record<string, unknown>} */ unsigned) {
  const signature = await keypair.sign(encode(lex(unsigned)));
  return {
    ...unsigned,
    sig: { key: keypair.did(), value: Buffer.from(signature).toString('base64url') },
  };
}

/** The same signature with the other `s`, which must be refused. */
function highS(/** @type {string} */ value) {
  const order = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n;
  const bytes = Buffer.from(value, 'base64url');
  const s = order - BigInt(`0x${bytes.subarray(32).toString('hex')}`);
  return Buffer.concat([
    bytes.subarray(0, 32),
    Buffer.from(s.toString(16).padStart(64, '0'), 'hex'),
  ]).toString('base64url');
}

/**
 * @param {{ did(): string }[]} keypairs
 * @param {object} [period] Of each key.
 */
const declarationOf = (keypairs, period = {}) => ({
  $type: DECLARATION,
  service: SERVICE,
  keys: keypairs.map((keypair) => ({ key: keypair.did(), validFrom: SINCE, ...period })),
  createdAt: SINCE,
});

/**
 * @param {object} value
 * @param {string} name
 * @returns {Record<string, unknown>} The value without this member.
 */
const without = (value, name) =>
  Object.fromEntries(Object.entries(value).filter(([key]) => key !== name));

/** @param {unknown} value In its JSON form. */
const digestOf = (value) =>
  createHash('sha256')
    .update(encode(lex(value)))
    .digest();

/** Base58btc without a prefix, for CIDs written in unusual ways. */
function base58(/** @type {Buffer} */ bytes) {
  const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let number = BigInt(`0x${bytes.toString('hex')}`);
  let out = '';
  for (; number > 0n; number /= 58n) out = alphabet[Number(number % 58n)] + out;
  return out;
}

async function cases() {
  const p256 = await testKey(P256Keypair, 'layer key');
  const k256 = await testKey(Secp256k1Keypair, 'layer key');
  const other = await testKey(P256Keypair, 'other layer key');
  const declaration = declarationOf([p256, k256]);

  const fields = {
    owner: OWNER,
    recipient: RECIPIENT,
    uri: URI,
    cid: await cidOf(record),
    record,
    deliveredAt: DELIVERED,
  };
  const copy = await signed(p256, fields);

  const linked = {
    ...record,
    link: { $link: 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4' },
    data: { $bytes: 'aGVsbG8' },
    nested: [{ zz: null, a: true, é: -5 }],
  };

  /**
   * @param {string} name
   * @param {any} value The copy.
   * @param {string} [reason] Absent for a valid case.
   * @param {object} [given] The declaration, if another.
   */
  const given = (name, value, reason, given = declaration) => {
    const rest = without(value, 'sig');
    return {
      name,
      copy: value,
      declaration: given,
      bytes: Buffer.from(encode(lex(rest))).toString('base64url'),
      expected: reason === undefined ? { valid: true } : { valid: false, reason },
    };
  };

  const wrongKey = await signed(other, fields);

  /**
   * A copy of another address, signed, so that only the address is wrong.
   *
   * @param {string} owner
   * @param {string} [type]
   */
  const at = (owner, type = MESSAGE) =>
    signed(p256, { ...fields, owner, uri: `entity://${owner}/${type}/3lab7x` });
  /**
   * A case without signed bytes: the copy has none, or the form is refused first.
   *
   * @param {string} name
   * @param {object} changes To the copy.
   */
  const malformed = (name, changes) => ({
    name,
    copy: { ...copy, ...changes },
    declaration,
    expected: { valid: false, reason: 'malformed' },
  });
  /**
   * @param {number} levels
   * @param {unknown} [leaf]
   */
  const nested = (levels, leaf = 1) => {
    let value = leaf;
    for (let i = 0; i < levels; i += 1) value = [value];
    return value;
  };
  const digest = digestOf(record);

  return {
    keys: [
      { did: p256.did(), privateKey: secret('layer key').toString('hex') },
      { did: k256.did(), privateKey: secret('layer key').toString('hex') },
      { did: other.did(), privateKey: secret('other layer key').toString('hex') },
    ],
    cases: [
      given('spec example, P-256', copy),
      given('K-256', await signed(k256, fields)),
      given(
        'record with a link, bytes and nested values',
        await signed(p256, { ...fields, record: linked, cid: await cidOf(linked) }),
      ),
      given('a $type and a later field, both signed', await signed(p256, { ...fields, extra: 1 })),
      given('declaration without service', copy, undefined, without(declaration, 'service')),
      given('altered recipient', { ...copy, recipient: 'did:plc:cyn' }, 'signature'),
      given('altered deliveredAt', { ...copy, deliveredAt: '2026-12-23T10:07:00Z' }, 'signature'),
      given('field added after signing', { ...copy, extra: 1 }, 'signature'),
      given('altered record', { ...copy, record: { ...record, text: 'It is cancelled.' } }, 'cid'),
      {
        name: 'missing recipient',
        copy: without(copy, 'recipient'),
        declaration,
        expected: { valid: false, reason: 'malformed' },
      },
      given('wrong key', { ...wrongKey, sig: { ...wrongKey.sig, key: p256.did() } }, 'signature'),
      given('key that is not declared', wrongKey, 'unknown-key'),
      given(
        'cid of another record',
        await signed(p256, { ...fields, cid: await cidOf({ ...record, text: 'Other' }) }),
        'cid',
      ),
      given(
        'owner that does not match the address',
        await signed(p256, { ...fields, owner: 'did:plc:cyn' }),
        'owner',
      ),
      given(
        'at:// address',
        await signed(p256, { ...fields, uri: `at://${OWNER}/${MESSAGE}/3lab7x` }),
        'owner',
      ),
      given(
        'key not yet valid',
        copy,
        'key-not-valid',
        declarationOf([p256], { validFrom: '2026-12-23T10:06:01Z' }),
      ),
      given(
        'key that ended at deliveredAt',
        copy,
        'key-not-valid',
        declarationOf([p256], { validUntil: DELIVERED }),
      ),
      given('declaration without keys', copy, 'declaration', declarationOf([])),
      given('declaration without $type', copy, 'declaration', { ...declaration, $type: undefined }),
      given('high S', { ...copy, sig: { ...copy.sig, value: highS(copy.sig.value) } }, 'signature'),
      given(
        'signature with padding',
        { ...copy, sig: { ...copy.sig, value: `${copy.sig.value}==` } },
        'signature',
      ),
      given('declaration with an invalid service', copy, undefined, {
        ...declaration,
        service: 5,
      }),
      given('declaration with an invalid updatedAt', copy, undefined, {
        ...declaration,
        updatedAt: 'junk',
      }),
      given('declaration with more than 1000 keys', copy, 'declaration', {
        ...declaration,
        keys: Array.from({ length: 1001 }, () => declaration.keys[0]),
      }),
      malformed('uri that is no URI', { uri: 'x' }),
      malformed('uri longer than 3072 bytes', { uri: `${URI}${'x'.repeat(3072)}` }),
      given('address of another DID method', await at('did:example:ana'), 'owner'),
      given('address with an uppercase did:plc', await at('did:plc:ANA'), 'owner'),
      given('address with an IP address as did:web', await at('did:web:127.0.0.1'), 'owner'),
      given(
        'address with an uppercase type domain',
        await at(OWNER, MESSAGE.charAt(0).toUpperCase() + MESSAGE.slice(1)),
        'owner',
      ),
      given('member of sig that is not in the data model', {
        ...copy,
        sig: { ...copy.sig, extra: 1.5 },
      }),
      malformed('sig.value longer than 1024 bytes', {
        sig: { ...copy.sig, value: 'A'.repeat(1025) },
      }),
      malformed('cid in base58', {
        cid: `z${base58(Buffer.from([1, 0x71, 0x12, 32, ...digest]))}`,
      }),
      malformed('CIDv0 as a link', {
        record: { link: { $link: base58(Buffer.from([0x12, 32, ...digest])) } },
      }),
      malformed('blob whose ref is not raw', {
        record: { blob: { $type: 'blob', ref: { $link: fields.cid }, mimeType: 'a/b', size: 1 } },
      }),
      malformed('bytes in the URL-safe alphabet', { record: { data: { $bytes: '-_8' } } }),
      malformed('bytes with incomplete padding', { record: { data: { $bytes: 'AA=' } } }),
      malformed('equal / and bytes', { record: { v: { '/': 'a', bytes: 'a' } } }),
      given(
        '/ and bytes that are both null',
        await signed(p256, { ...fields, extra: { '/': null, bytes: null } }),
      ),
      malformed('sig.value that is not text', {
        sig: { ...copy.sig, value: { '/': 1, bytes: 1 } },
      }),
      malformed('sig.value that the library cannot read as text', {
        sig: { ...copy.sig, value: { '/': 1, bytes: 1, toString: 1 } },
      }),
      malformed('sig.value with a lone surrogate', { sig: { ...copy.sig, value: '\ud800' } }),
      malformed('number that is not whole', { record: { n: 1.5 } }),
      malformed('$type of another definition', { $type: 'org.example.layer.defs' }),
      given(
        'link at the deepest level',
        await signed(p256, {
          ...fields,
          extra: nested(256, { $link: fields.cid }),
        }),
      ),
      malformed('nested too deeply', { extra: nested(257) }),
      given(
        'day that the month lacks',
        await signed(p256, { ...fields, deliveredAt: '2027-02-29T10:06:00Z' }),
      ),
      malformed('datetime before the year 0000', { deliveredAt: '0000-01-01T00:00:00+01:00' }),
      given(
        'key that ended less than a millisecond after deliveredAt',
        copy,
        'key-not-valid',
        declarationOf([p256], { validUntil: '2026-12-23T10:06:00.0001Z' }),
      ),
      given(
        'key valid from less than a millisecond after deliveredAt',
        copy,
        undefined,
        declarationOf([p256], { validFrom: '2026-12-23T10:06:00.0001Z' }),
      ),
    ],
  };
}

/**
 * The CAR file of `com.atproto.sync.getRecord` for the declaration of a
 * repository, signed by an account key. `Repo.create` would use the clock.
 *
 * @param {string} did
 * @param {import('@atproto/crypto').Keypair} keypair
 * @param {any} declaration
 */
export async function proofOf(did, keypair, declaration) {
  const blocks = new BlockMap();
  const storage = new MemoryBlockstore();
  let data = await MST.create(storage);
  // A second record, so that the proof holds only a part of the repository.
  for (const [path, value] of /** @type {const} */ ([
    [`${DECLARATION}/self`, declaration],
    [`${MESSAGE}/3lab7x`, record],
  ])) {
    data = await data.add(path, await blocks.add(lex(value)));
  }
  const tree = await data.getUnstoredBlocks();
  blocks.addBlocks(tree.blocks);
  const commit = await signCommit(
    { did, version: 3, rev: '3lab7xaaaaa22', prev: null, data: tree.root },
    keypair,
  );
  const root = await blocks.add(commit);
  await storage.putMany(blocks);
  const parts = [];
  for await (const part of getRecords(storage, root, [{ collection: DECLARATION, rkey: 'self' }])) {
    parts.push(part);
  }
  return Buffer.concat(parts);
}

export async function bundles() {
  const layer = await testKey(P256Keypair, 'layer key');
  const account = await testKey(Secp256k1Keypair, 'account key');
  const next = await testKey(Secp256k1Keypair, 'next account key');
  const rotation = await testKey(Secp256k1Keypair, 'rotation key');
  const time = '2026-12-23T10:07:00Z';

  const { op, did: plc } = await createOp({
    signingKey: account.did(),
    handle: 'ana.example',
    pds: 'https://pds.example',
    rotationKeys: [rotation.did()],
    signer: rotation,
  });
  const update = await updateAtprotoSigningKeyOp(op, rotation, next.did());
  const web = 'did:web:ana.example';
  const webDocument = {
    id: web,
    verificationMethod: [
      {
        id: `${web}#atproto`,
        type: 'Multikey',
        controller: web,
        publicKeyMultibase: account.did().slice('did:key:'.length),
      },
    ],
  };

  const declaration = declarationOf([layer]);
  const left = { ...declaration, service: undefined };

  /**
   * @param {string} owner
   * @param {{ declared?: object, identity?: object }} [options]
   */
  const bundle = async (owner, { declared = declaration, identity } = {}) => ({
    copy: await signed(layer, {
      owner,
      recipient: RECIPIENT,
      uri: `entity://${owner}/${MESSAGE}/3lab7x`,
      cid: await cidOf(record),
      record,
      deliveredAt: DELIVERED,
    }),
    receivedAt: time,
    declaration: {
      record: JSON.parse(JSON.stringify(declared)),
      proof: {
        $bytes: (await proofOf(owner, account, lex(JSON.parse(JSON.stringify(declared)))))
          .toString('base64')
          .replace(/=+$/, ''),
      },
      fetchedAt: time,
    },
    ...(identity === undefined ? {} : { identity: { fetchedAt: time, ...identity } }),
  });

  const complete = await bundle(plc, { identity: { operations: [op] } });
  const proof = Buffer.from(complete.declaration.proof.$bytes, 'base64');
  const broken = Buffer.from(proof);
  broken[broken.length - 1] = (broken.at(-1) ?? 0) ^ 1;
  /** @param {Buffer} bytes */
  const withProof = (bytes) => ({
    ...complete,
    declaration: {
      ...complete.declaration,
      proof: { $bytes: bytes.toString('base64').replace(/=+$/, '') },
    },
  });
  const another = await bundle(web);

  /**
   * @param {string} name
   * @param {object} value
   * @param {object} expected
   */
  const given = (name, value, expected) => ({ name, bundle: value, expected });
  /** @param {string} accountKey */
  const verified = (accountKey) => ({ status: 'verified', accountKey });
  /** @param {string} reason */
  const invalid = (reason) => ({ status: 'invalid', reason });
  const notChecked = { status: 'account-not-checked', accountKey: 'not-checked' };

  return {
    cases: [
      given('did:plc', complete, verified('current')),
      given(
        'did:plc, account key changed later',
        await bundle(plc, { identity: { operations: [op, update] } }),
        verified('earlier'),
      ),
      given(
        'did:web',
        await bundle(web, { identity: { document: webDocument } }),
        verified('as-seen'),
      ),
      given(
        'declaration without service',
        await bundle(plc, { declared: left, identity: { operations: [op] } }),
        verified('current'),
      ),
      given('no identity data', await bundle(plc), notChecked),
      given(
        'identity data of the other DID method',
        await bundle(plc, { identity: { document: webDocument } }),
        notChecked,
      ),
      given('broken repository proof', withProof(broken), invalid('proof')),
      given(
        'missing block',
        withProof(proof.subarray(0, proof.length - lastFrame(proof))),
        invalid('proof'),
      ),
      given(
        'proof of another repository',
        { ...complete, declaration: another.declaration },
        invalid('proof'),
      ),
      given(
        'declaration that differs from the proven one',
        {
          ...complete,
          declaration: {
            ...complete.declaration,
            record: { ...declaration, updatedAt: time },
          },
        },
        invalid('proof'),
      ),
      given(
        'changed operation log',
        {
          ...complete,
          identity: { fetchedAt: time, operations: [{ ...op, alsoKnownAs: ['at://cyn.example'] }] },
        },
        invalid('identity'),
      ),
      given(
        'operation log of another DID',
        await bundle(plc, {
          identity: {
            operations: [
              (
                await createOp({
                  signingKey: account.did(),
                  handle: 'ben.example',
                  pds: 'https://pds.example',
                  rotationKeys: [rotation.did()],
                  signer: rotation,
                })
              ).op,
            ],
          },
        }),
        invalid('identity'),
      ),
      given(
        'document with another account key',
        await bundle(web, {
          identity: {
            document: {
              ...webDocument,
              verificationMethod: [
                {
                  ...webDocument.verificationMethod[0],
                  publicKeyMultibase: next.did().slice('did:key:'.length),
                },
              ],
            },
          },
        }),
        invalid('account-signature'),
      ),
    ],
  };
}

/** The length of the last block of a CAR file, with its length prefix. */
function lastFrame(/** @type {Buffer} */ car) {
  let offset = 0;
  let last = 0;
  while (offset < car.length) {
    let size = 0;
    let shift = 0;
    let at = offset;
    let byte;
    do {
      byte = car[at++] ?? 0;
      size += (byte & 0x7f) * 2 ** shift;
      shift += 7;
    } while (byte & 0x80);
    last = at - offset + size;
    offset += last;
  }
  return last;
}

export async function generate() {
  return { 'cases.json': file(await cases()), 'bundles.json': file(await bundles()) };
}
