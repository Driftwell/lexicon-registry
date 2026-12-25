// Vectors of the address proof. Signs with the libraries directly, not with the
// package's code, so that its tests compare two paths.
import { P256Keypair } from '@atproto/crypto';
import { encode } from '@atproto/lex-cbor';
import { createHash } from 'node:crypto';

// Written in one piece, so that `set-namespace` renames it and signs again.
const TYPE = 'org.example.content.addressProof';

const ADDRESS = 'https://blog.example/ana';
const ACCOUNT = 'did:plc:ana';
const uri = (account = ACCOUNT, key = '3lab2c') =>
  `at://${account}/site.standard.publication/${key}`;

/**
 * A key that anyone can derive from its phrase. For tests only: never accept it.
 *
 * @param {string} name
 */
const testKey = (name) =>
  P256Keypair.import(createHash('sha256').update(`public test key: ${name}`).digest());

/**
 * @param {P256Keypair} keypair
 * @param {Record<string, string>} [fields]
 * @param {string} [publication]
 */
async function sign(keypair, fields = {}, publication = uri()) {
  const proof = {
    $type: TYPE,
    address: ADDRESS,
    state: 'active',
    issuedAt: '2026-12-23T10:00:00Z',
    signedAt: '2026-12-23T10:00:00Z',
    ...fields,
  };
  const signature = await keypair.sign(encode({ ...proof, publication }));
  const value = Buffer.from(signature).toString('base64url');
  return { ...proof, sig: { key: keypair.did(), value } };
}

/** @param {object} addressProof */
const publication = (addressProof, url = ADDRESS) => ({
  $type: 'site.standard.publication',
  url,
  name: "Ana's blog",
  addressProof,
});

export async function generate() {
  const current = await testKey('current');
  const old = await testKey('old');
  const unknown = await testKey('not in the list');
  const acceptedKeys = [current.did(), old.did()];

  const active = await sign(current);
  const removed = await sign(current, { state: 'removed', signedAt: '2026-12-24T10:00:00Z' });

  /**
   * @param {{ state: string, signedAt: string }} proof
   * @param {boolean} serve
   */
  const valid = ({ state, signedAt }, serve) => ({
    valid: true,
    state,
    serve,
    reserve: true,
    address: ADDRESS,
    issuedAt: active.issuedAt,
    signedAt,
  });
  /** @param {string} reason */
  const invalid = (reason) => ({ valid: false, reason });

  /**
   * @param {string} name
   * @param {ReturnType<typeof publication>} record
   * @param {object} expected
   */
  const given = (name, record, expected, at = uri()) => ({
    name,
    uri: at,
    publication: record,
    expected,
  });

  const cases = [
    given('active', publication(active), valid(active, true)),
    given(
      'active, url with a trailing slash',
      publication(active, `${ADDRESS}/`),
      valid(active, true),
    ),
    given('removed', publication(removed), valid(removed, false)),
    given('old key still in the list', publication(await sign(old)), valid(active, true)),
    given(
      'unknown state',
      publication(await sign(current, { state: 'paused' })),
      valid({ ...active, state: 'paused' }, false),
    ),
    given(
      'copied to another account',
      publication(active),
      invalid('bad-signature'),
      uri('did:plc:ben'),
    ),
    given(
      'copied to another record',
      publication(active),
      invalid('bad-signature'),
      uri(ACCOUNT, '3lab9d'),
    ),
    given(
      'changed address',
      publication({ ...active, address: 'https://blog.example/ben' }, 'https://blog.example/ben'),
      invalid('bad-signature'),
    ),
    given(
      'removed changed to active without a new signature',
      publication({ ...removed, state: 'active' }),
      invalid('bad-signature'),
    ),
    given('unknown key', publication(await sign(unknown)), invalid('unknown-key')),
    given(
      'url does not match',
      publication(active, 'https://blog.example/ben'),
      invalid('url-mismatch'),
    ),
    given(
      'address with a trailing slash, correctly signed',
      publication(await sign(current, { address: `${ADDRESS}/` })),
      invalid('invalid-address'),
    ),
  ];

  return { 'cases.json': `${JSON.stringify({ acceptedKeys, cases }, null, 2)}\n` };
}
