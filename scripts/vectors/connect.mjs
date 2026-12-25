// Vectors of the connect request. Signs with the libraries directly, not with
// the package's code, so that its tests compare two paths.
import { P256Keypair, Secp256k1Keypair } from '@atproto/crypto';
import { createHash } from 'node:crypto';

// Written in one piece, so that `set-namespace` renames them and signs again.
const TASK = 'org.example.task';
const GRANT = 'org.example.layer.grant';

const SERVICE = 'did:web:tasks.example';
const AUDIENCE = 'did:web:layer.example#entity_layer';
const OWNER = 'did:plc:ana';
const RETURN = 'https://tasks.example/connected';
const NOW = '2026-12-25T10:00:00Z';
const IAT = Date.parse(NOW) / 1000;
const ID = '01JFTB3K5D';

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

/** @param {{ did(): string }} keypair */
const serviceDocument = (keypair) => ({
  id: SERVICE,
  verificationMethod: [
    {
      id: `${SERVICE}#atproto`,
      type: 'Multikey',
      controller: SERVICE,
      publicKeyMultibase: keypair.did().slice('did:key:'.length),
    },
  ],
  service: [{ id: '#tasks', type: 'TaskService', serviceEndpoint: 'https://tasks.example' }],
});

const readTasks = { type: TASK, access: 'read', copy: 'cached', reason: 'To show your tasks' };
const inboxRead = { name: 'inboxRead', reason: 'To show your mail' };

const claims = {
  iss: SERVICE,
  aud: AUDIENCE,
  sub: OWNER,
  iat: IAT,
  exp: IAT + 300,
  jti: ID,
  returnUri: RETURN,
  state: 'b3BhcXVl',
  types: [readTasks],
  methods: [inboxRead],
};

export async function generate() {
  const k256 = await testKey(Secp256k1Keypair, 'connect service');
  const p256 = await testKey(P256Keypair, 'connect service');

  /**
   * @param {Record<string, unknown>} [changes] Claims that differ.
   * @param {Record<string, unknown>} [header] Header fields that differ.
   * @param {typeof k256 | typeof p256} [keypair]
   */
  const sign = async (changes = {}, header = {}, keypair = k256) => {
    const head = { typ: 'connect-request+jwt', alg: keypair.jwtAlg, ...header };
    const signed = `${part(head)}.${part({ ...claims, ...changes })}`;
    const signature = await keypair.sign(Buffer.from(signed));
    return `${signed}.${Buffer.from(signature).toString('base64url')}`;
  };

  const returnTo = { returnUri: RETURN, state: claims.state };

  /** The checked request of the claims with changes. */
  const accepted = (changes = {}) => {
    const { iss, sub, jti, exp, returnUri, state, types, methods } = { ...claims, ...changes };
    const expiresAt = new Date(exp * 1000).toISOString();
    const request = { iss, sub, jti, expiresAt, returnUri, state, types, methods };
    return { valid: true, request: { ...request, unknownMethods: [] } };
  };

  /**
   * A failure of an early check, which gives no address to return to.
   *
   * @param {string} reason
   */
  const refused = (reason) => ({ valid: false, reason });

  /**
   * A failure after the return address passed.
   *
   * @param {string} reason
   */
  const returned = (reason) => ({ valid: false, reason, returnTo });

  /**
   * @param {string} name
   * @param {string} token
   * @param {object} expected
   * @param {object} [inputs] Inputs of the check that differ.
   */
  const given = (name, token, expected, inputs = {}) => ({
    name,
    token,
    didDocument: serviceDocument(k256),
    audience: AUDIENCE,
    owner: OWNER,
    now: NOW,
    usedIds: /** @type {{ iss: string, jti: string }[]} */ ([]),
    ...inputs,
    expected,
  });

  const valid = await sign();
  const [head, body, signature] = valid.split('.');

  /** A correctly signed request that returns elsewhere. */
  const elsewhere = async (/** @type {string} */ name, /** @type {string} */ returnUri) =>
    given(name, await sign({ returnUri }), refused('return-address'));

  /** An API token of the service: the same key, another type. */
  const apiClaims = {
    iss: SERVICE,
    aud: AUDIENCE,
    lxm: 'org.example.layer.listGrants',
    iat: IAT,
    exp: IAT + 60,
    jti: ID,
  };
  const apiSigned = `${part({ typ: 'JWT', alg: k256.jwtAlg })}.${part(apiClaims)}`;
  const apiSignature = Buffer.from(await k256.sign(Buffer.from(apiSigned))).toString('base64url');

  const two = [inboxRead, { name: 'calendarRead', reason: 'To show your calendar' }];
  const unknownPermission = accepted();

  const cases = [
    given('valid, ES256K', valid, accepted()),
    given('valid, ES256', await sign({}, {}, p256), accepted(), {
      didDocument: serviceDocument(p256),
    }),
    given('unknown permission', await sign({ methods: two }), {
      valid: true,
      request: { ...unknownPermission.request, unknownMethods: [two[1]] },
    }),
    given('longer than 8,000 characters', 'a'.repeat(8001), refused('too-long')),
    given('two parts only', `${head}.${body}`, refused('malformed')),
    given('API token used as a connect request', `${apiSigned}.${apiSignature}`, refused('type')),
    given('algorithm none', await sign({}, { alg: 'none' }), refused('algorithm')),
    given('document of another service', valid, refused('issuer'), {
      didDocument: { ...serviceDocument(k256), id: 'did:web:other.example' },
    }),
    given(
      'returnUri changed after signing',
      `${head}.${part({ ...claims, returnUri: 'https://tasks.example/other' })}.${signature}`,
      refused('signature'),
    ),
    given('for another layer', valid, refused('audience'), {
      audience: 'did:web:other.example#entity_layer',
    }),
    await elsewhere('look-alike host', 'https://tasks.example.evil.example/connected'),
    await elsewhere('subdomain', 'https://app.tasks.example/connected'),
    await elsewhere('another port', 'https://tasks.example:8443/connected'),
    await elsewhere('http address', 'http://tasks.example/connected'),
    given(
      'reason missing',
      await sign({ types: [{ ...readTasks, reason: '' }] }),
      returned('claims'),
    ),
    given(
      'unknown field in an entry',
      await sign({ types: [{ ...readTasks, items: [] }] }),
      returned('unknown-field'),
    ),
    given(
      'protected type',
      await sign({ types: [{ ...readTasks, type: GRANT }] }),
      returned('layer-type'),
    ),
    given('valid for more than 10 minutes', await sign({ exp: IAT + 601 }), returned('lifetime')),
    given(
      'issued in the future',
      await sign({ iat: IAT + 61, exp: IAT + 361 }),
      returned('not-yet-valid'),
    ),
    given('expired', valid, returned('expired'), { now: '2026-12-25T10:05:00Z' }),
    given('the wrong person', valid, returned('other-person'), { owner: 'did:plc:ben' }),
    given('used before', valid, returned('replayed'), { usedIds: [{ iss: SERVICE, jti: ID }] }),
  ];

  return { 'cases.json': `${JSON.stringify({ cases }, null, 2)}\n` };
}
