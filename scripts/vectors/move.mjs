// Vectors of the planned move (`layer.confirmMove`). Signs with the libraries
// directly and writes the expected values by hand, so that the package's tests
// compare two paths.
import { P256Keypair, Secp256k1Keypair } from '@atproto/crypto';
import { createHash } from 'node:crypto';

// Written in one piece, so that `set-namespace` renames them and signs again.
const METHOD = 'org.example.layer.confirmMove';
const DECLARATION = 'org.example.layer.declaration';

const OWNER = 'did:plc:ana';
const OLD = 'did:web:old.example#entity_layer';
const NEW = 'did:web:new.example#entity_layer';
const OTHER = 'did:web:other.example#entity_layer';
const CID = 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4';
const OTHER_CID = 'bafyreidfayvfuwqa7qlnopdjiqrxzs6blmoeu4rujcjtnci5beludirz2a';
const MOVE_ID = 'q3J9fH2kLmN8pQrS5tUvWx';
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

/** @param {unknown} value */
const file = (value) => `${JSON.stringify(value, null, 2)}\n`;

const request = { moveId: MOVE_ID, manifestCid: CID, newService: NEW };

function requests() {
  const open = { open: true, heldUntil: at(300), declarationCid: CID };
  const closed = { open: false };

  /**
   * @param {string} name
   * @param {object} changes
   * @param {'valid' | 'malformed'} expected
   */
  const input = (name, changes, expected) => ({
    name,
    input: { ...request, ...changes },
    expected,
  });

  /**
   * @param {string} name
   * @param {object} body
   * @param {object} [expected]
   */
  const answer = (name, body, expected = closed) => ({ name, body, expected });

  return {
    inputs: [
      input('complete', {}, 'valid'),
      input('longest move ID', { moveId: 'a'.repeat(128) }, 'valid'),
      input('short move ID', { moveId: MOVE_ID.slice(1) }, 'malformed'),
      input('long move ID', { moveId: 'a'.repeat(129) }, 'malformed'),
      input('move ID that is not base64url', { moveId: `${MOVE_ID}=` }, 'malformed'),
      input('newService without service ID', { newService: 'did:web:new.example' }, 'malformed'),
      input('manifestCid that is no CID', { manifestCid: 'export-1' }, 'malformed'),
    ],
    // The body of a response with status 200, and how the new server reads it.
    outputs: [
      answer('open', open, open),
      answer('not open', closed),
      answer('open without declarationCid', { open: true, heldUntil: at(300) }),
      answer('open without heldUntil', { open: true, declarationCid: CID }),
      answer('open as a string', { ...open, open: 'true' }),
    ],
    // Every error is read as a negative answer.
    errors: [
      { status: 400, error: 'AccountUnavailable' },
      { status: 400, error: 'InvalidRequest' },
      { status: 401, error: 'AuthenticationRequired' },
      { status: 429, error: 'RateLimitExceeded' },
      { status: 500, error: 'InternalServerError' },
    ].map(({ status, error }) => ({ status, body: { error }, expected: closed })),
  };
}

async function auth() {
  const k256 = await testKey(Secp256k1Keypair, 'move owner');
  const p256 = await testKey(P256Keypair, 'move owner');
  const server = await testKey(Secp256k1Keypair, 'move new server');

  /** @param {{ did(): string }} keypair */
  const document = (keypair) => ({
    id: OWNER,
    verificationMethod: [
      {
        id: `${OWNER}#atproto`,
        type: 'Multikey',
        controller: OWNER,
        publicKeyMultibase: keypair.did().slice('did:key:'.length),
      },
    ],
  });

  const claims = { iss: OWNER, aud: OLD, lxm: METHOD, iat: IAT, exp: IAT + 60, jti: 'token-1' };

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

  const accepted = { valid: true, jti: claims.jti, expiresAt: at(60) };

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
    audience: OLD,
    owner: OWNER,
    now: NOW,
    usedIds: /** @type {{ iss: string, jti: string }[]} */ ([]),
    ...inputs,
    expected: typeof expected === 'string' ? { valid: false, reason: expected } : expected,
  });

  const valid = await sign();
  return {
    cases: [
      given('valid, ES256K', valid, accepted),
      given('valid, ES256', await sign({}, p256), accepted, { didDocument: document(p256) }),
      given(
        'issuer is the new server',
        await sign({ iss: 'did:web:new.example' }, server),
        'issuer',
      ),
      given('another owner', await sign({ iss: 'did:plc:ben' }), 'issuer'),
      given('signed by the new server as the owner', await sign({}, server), 'signature'),
      given('wrong aud', await sign({ aud: OTHER }), 'audience'),
      given('wrong lxm', await sign({ lxm: 'com.atproto.repo.createRecord' }), 'method'),
      given('expired', valid, 'expired', { now: at(60) }),
      given('reused jti', valid, 'replayed', { usedIds: [{ iss: OWNER, jti: claims.jti }] }),
    ],
  };
}

function state() {
  /** @param {string | undefined} service */
  const declared = (service, cid = CID) => ({
    cid,
    record: {
      $type: DECLARATION,
      ...(service === undefined ? {} : { service }),
      keys: [{ key: 'did:key:zOld', validFrom: '2026-01-01T00:00:00Z' }],
      createdAt: '2026-01-01T00:00:00Z',
    },
  });

  /**
   * @param {number} seconds
   * @param {boolean} open
   * @param {{ request?: object, declaration?: object }} [changes]
   */
  const ask = (seconds, open, changes = {}) => ({
    do: 'ask',
    now: at(seconds),
    request,
    declaration: declared(OLD),
    ...changes,
    expected: open
      ? { open: true, heldUntil: at(seconds + 300), declarationCid: CID }
      : { open: false },
  });

  /**
   * @param {number} seconds
   * @param {'refused' | 'cancel' | 'write'} expected
   */
  const cancel = (seconds, expected) => ({ do: 'cancel', now: at(seconds), expected });

  /** @param {boolean} expected Whether the old server accepts changes. */
  const changes = (expected) => ({ do: 'change', expected });

  const written = { do: 'cancel-written' };
  const other = { request: { ...request, newService: OTHER } };

  return {
    service: OLD,
    // Each case starts with one open move, never confirmed, and unchanged data.
    move: { moveId: MOVE_ID, manifestCid: CID, state: 'open', changed: false },
    cases: [
      { name: 'open', steps: [changes(true), ask(0, true), changes(false), changes(false)] },
      { name: 'cancelled before any answer', steps: [cancel(0, 'cancel'), ask(1, false)] },
      {
        name: 'cancelled after an answer',
        steps: [
          ask(0, true),
          cancel(299, 'refused'),
          cancel(300, 'write'),
          ask(301, false),
          changes(false),
          written,
          ask(302, false),
          changes(true),
        ],
      },
      {
        name: 'another manifestCid',
        steps: [ask(0, false, { request: { ...request, manifestCid: OTHER_CID } }), changes(true)],
      },
      { name: 'changed data', steps: [{ do: 'edit' }, ask(0, false), changes(true)] },
      {
        name: 'repeated call',
        steps: [ask(0, true), ask(120, true), cancel(419, 'refused'), cancel(420, 'write')],
      },
      {
        name: 'second newService during a hold',
        steps: [ask(0, true), ask(299, false, other), ask(300, true, other)],
      },
      {
        name: 'no change after the hold ran out',
        steps: [ask(0, true), changes(false), { ...changes(false), now: at(3600) }],
      },
      {
        name: 'declaration already changed',
        steps: [ask(0, false, { declaration: declared(NEW, OTHER_CID) }), changes(true)],
      },
      {
        name: 'declaration without service',
        steps: [ask(0, false, { declaration: declared(undefined) }), changes(true)],
      },
    ],
  };
}

export async function generate() {
  return {
    'requests.json': file(requests()),
    'auth.json': file(await auth()),
    'state.json': file(state()),
  };
}
