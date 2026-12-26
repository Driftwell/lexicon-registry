// Vectors of notices (`layer.notify`). Signs with the libraries directly and
// writes the expected values by hand, so that the package's tests compare two
// paths.
import { P256Keypair, Secp256k1Keypair } from '@atproto/crypto';
import { createHash } from 'node:crypto';

// Written in one piece, so that `set-namespace` renames them and signs again.
const METHOD = 'org.example.layer.notify';
const MESSAGE = 'org.example.message';
const TASK = 'org.example.task';

const SENDER = 'did:plc:ana';
const RECIPIENT = 'did:web:ben.example';
const AUDIENCE = 'did:web:layer.example#entity_layer';
const URI = `entity://${SENDER}/${MESSAGE}/3lab7x`;
const NOW = '2026-12-25T10:00:00Z';
const IAT = Date.parse(NOW) / 1000;

/** @param {number} seconds After `NOW`. */
const at = (seconds) => new Date(Date.parse(NOW) + seconds * 1000).toISOString();

/**
 * A key that anyone can derive from its phrase. For tests only: never accept it.
 *
 * @param {typeof P256Keypair | typeof Secp256k1Keypair} Keypair
 * @param {string} name
 */
const testKey = (Keypair, name) =>
  Keypair.import(createHash('sha256').update(`public test key: ${name}`).digest());

/** @param {unknown} value */
const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

const notice = { event: 'shared', uri: URI, collection: MESSAGE, noticeId: '01JFTB3K5D' };

function requests() {
  /**
   * @param {string} name
   * @param {object} input
   * @param {'valid' | 'malformed'} check
   */
  const given = (name, input, check) => ({ name, input, check });
  const withoutId = Object.fromEntries(
    Object.entries(notice).filter(([name]) => name !== 'noticeId'),
  );

  return [
    given('shared', notice, 'valid'),
    given('updated', { ...notice, event: 'updated' }, 'valid'),
    given('deleted', { ...notice, event: 'deleted' }, 'valid'),
    given('unshared', { ...notice, event: 'unshared' }, 'valid'),
    given('a later event', { ...notice, event: 'restored' }, 'valid'),
    given('longest noticeId', { ...notice, noticeId: 'a'.repeat(128) }, 'valid'),
    given('long noticeId', { ...notice, noticeId: 'a'.repeat(129) }, 'malformed'),
    given('noticeId with a space', { ...notice, noticeId: 'a b' }, 'malformed'),
    given('without noticeId', withoutId, 'malformed'),
    given('type that differs from the address', { ...notice, collection: TASK }, 'malformed'),
    given('public record', { ...notice, uri: `at://${SENDER}/${MESSAGE}/3lab7x` }, 'malformed'),
    given('content', { ...notice, text: 'It is booked.' }, 'malformed'),
    // The schema library takes such an object for a link, and would read it as text.
    given(
      'object with content as event',
      { ...notice, event: { '/': 1, bytes: 1, content: 'It is booked.' } },
      'malformed',
    ),
    given(
      'object with a toString member as event',
      { ...notice, event: { '/': 1, bytes: 1, toString: 1 } },
      'malformed',
    ),
  ];
}

async function tokens() {
  const k256 = await testKey(Secp256k1Keypair, 'notice sender');
  const p256 = await testKey(P256Keypair, 'notice sender');
  const server = await testKey(Secp256k1Keypair, 'notice sender server');

  /** @param {{ did(): string }} keypair */
  const document = (keypair) => ({
    id: SENDER,
    verificationMethod: [
      {
        id: `${SENDER}#atproto`,
        type: 'Multikey',
        controller: SENDER,
        publicKeyMultibase: keypair.did().slice('did:key:'.length),
      },
    ],
  });

  const claims = {
    iss: SENDER,
    aud: AUDIENCE,
    lxm: METHOD,
    iat: IAT,
    exp: IAT + 60,
    jti: 'token-1',
  };

  /**
   * @param {object} [changes] Claims that differ.
   * @param {typeof k256 | typeof p256} [keypair]
   */
  const sign = async (changes = {}, keypair = k256) => {
    const head = { typ: 'JWT', alg: keypair.jwtAlg };
    const signed = `${part(head)}.${part({ ...claims, ...changes })}`;
    const signature = await keypair.sign(Buffer.from(signed));
    return `${signed}.${Buffer.from(signature).toString('base64url')}`;
  };

  const accepted = { valid: true, sender: SENDER, jti: claims.jti, expiresAt: at(60) };

  /**
   * @param {string} name
   * @param {string} token
   * @param {string | object} expected The reason of a refusal, or the result.
   * @param {object} [inputs] Inputs of the check that differ.
   */
  const given = (name, token, expected, inputs = {}) => ({
    name,
    token,
    didDocument: document(k256),
    audience: AUDIENCE,
    sender: SENDER,
    now: NOW,
    usedIds: /** @type {{ iss: string, jti: string }[]} */ ([]),
    ...inputs,
    expected: typeof expected === 'string' ? { valid: false, reason: expected } : expected,
  });

  const valid = await sign();
  return [
    given('valid, ES256K', valid, accepted),
    given('valid, ES256', await sign({}, p256), accepted, { didDocument: document(p256) }),
    given(
      "issuer is the sender's layer server",
      await sign({ iss: 'did:web:old.example' }, server),
      'issuer',
    ),
    given('issuer is the recipient', await sign({ iss: RECIPIENT }), 'issuer'),
    given('signed by the server as the sender', await sign({}, server), 'signature'),
    given('wrong aud', await sign({ aud: 'did:web:other.example#entity_layer' }), 'audience'),
    given('wrong lxm', await sign({ lxm: 'com.atproto.repo.createRecord' }), 'method'),
    given('without jti', await sign({ jti: undefined }), 'malformed'),
    given('expired', valid, 'expired', { now: at(60) }),
    given('reused jti', valid, 'replayed', { usedIds: [{ iss: SENDER, jti: claims.jti }] }),
  ];
}

export async function generate() {
  const value = { requests: requests(), tokens: await tokens() };
  return { 'cases.json': `${JSON.stringify(value, null, 2)}\n` };
}
