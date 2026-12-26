import type { Keypair } from '@atproto/crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  buildConnectResponse,
  checkConnectRequest,
  CONNECT_LIMITS,
  connectUrl,
  createConnectRequest,
  findConnectPage,
  readConnectIssuer,
  readConnectResponse,
  type ConnectFailure,
  type ConnectTypeRequest,
} from '../src/connect.js';
import { $type as DECLARATION } from '../src/generated/org/example/layer/declaration.defs.js';
import { $type as GRANT } from '../src/generated/org/example/layer/grant.defs.js';
import { $type as IGNORE } from '../src/generated/org/example/vouch/ignore.defs.js';
import {
  at,
  AUDIENCE,
  keys,
  LAYER,
  NOW,
  OWNER,
  readTasks,
  request,
  RETURN,
  SERVICE,
  serviceDocument,
  usedIds,
} from './connect-helpers.js';

let keypair: Keypair;
beforeAll(async () => {
  keypair = await keys.ES256K();
});

const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const read = (token: string, index: number) =>
  JSON.parse(Buffer.from(token.split('.')[index] ?? '', 'base64url').toString());

/** A token with any header and claims, correctly signed. */
async function sign(claims: object, header: object = {}): Promise<string> {
  const signed = `${part({ typ: 'connect-request+jwt', alg: keypair.jwtAlg, ...header })}.${part(claims)}`;
  const signature = await keypair.sign(Buffer.from(signed));
  return `${signed}.${Buffer.from(signature).toString('base64url')}`;
}

/** A valid request with some claims changed, and signed again. */
const changed = async (claims: object) => sign({ ...read(await request(keypair), 1), ...claims });

const check = (token: string, options: Partial<Parameters<typeof checkConnectRequest>[0]> = {}) =>
  checkConnectRequest({
    token,
    didDocument: serviceDocument(keypair),
    audience: AUDIENCE,
    owner: OWNER,
    now: NOW,
    remember: usedIds(),
    ...options,
  });

async function reason(
  token: string,
  options: Partial<Parameters<typeof checkConnectRequest>[0]> = {},
): Promise<ConnectFailure | 'valid'> {
  const result = await check(token, options);
  return result.valid ? 'valid' : result.reason;
}

describe('findConnectPage', () => {
  const without = {
    $type: DECLARATION,
    keys: [
      {
        key: 'did:key:zDnaekoxj2Bp1rWJZjmvaFs2gMc6M89xDT9LpGqXUHeiWKiEw',
        validFrom: '2026-12-23T10:00:00Z',
      },
    ],
    createdAt: '2026-12-23T10:00:00Z',
  };
  const declaration = { ...without, service: AUDIENCE };
  const document = (endpoint: unknown, id = LAYER) => ({
    id,
    service: [{ id: '#entity_layer', type: 'EntityLayer', serviceEndpoint: endpoint }],
  });
  const didDocument = document('https://layer.example');

  it('gives an address only for a declaration with a service', () => {
    expect(findConnectPage({ declaration, didDocument })).toEqual({
      result: 'page',
      url: 'https://layer.example/connect',
      audience: AUDIENCE,
      did: LAYER,
    });
    expect(findConnectPage({ declaration: without, didDocument })).toEqual({ result: 'no-layer' });
    expect(findConnectPage({ declaration: undefined, didDocument })).toEqual({
      result: 'no-layer',
    });
  });

  it('keeps a path, without its last slash', () => {
    const page = findConnectPage({ declaration, didDocument: document('https://a.example/el/') });
    expect(page).toMatchObject({ url: 'https://a.example/el/connect' });
  });

  it.each([
    ['no document', undefined],
    ['a document of another DID', document('https://layer.example', 'did:web:other.example')],
    ['no such service', { id: LAYER, service: [] }],
    ['an http endpoint', document('http://layer.example')],
    ['a user', document('https://user@layer.example')],
    ['a query', document('https://layer.example/?a=1')],
    ['a fragment', document('https://layer.example/#a')],
    ['an endpoint that is no text', document({ uri: 'https://layer.example' })],
  ])('gives no address for %s', (_name, didDocument) => {
    expect(findConnectPage({ declaration, didDocument })).toEqual({ result: 'invalid' });
  });

  it('gives the address with the request', () => {
    expect(connectUrl({ url: 'https://layer.example/connect' }, 'a.b.c')).toBe(
      'https://layer.example/connect?request=a.b.c',
    );
  });
});

describe('createConnectRequest', () => {
  it.each(['ES256K', 'ES256'] as const)('makes an %s token with its claims', async (alg) => {
    const signer = await keys[alg]();
    const token = await request(signer);
    expect(read(token, 0)).toEqual({ typ: 'connect-request+jwt', alg });
    expect(read(token, 1)).toEqual({
      iss: SERVICE,
      aud: AUDIENCE,
      sub: OWNER,
      iat: NOW.getTime() / 1000,
      exp: NOW.getTime() / 1000 + 300,
      jti: expect.any(String),
      returnUri: RETURN,
      state: 'state-1',
      types: [readTasks],
      methods: [],
    });
    expect(await reason(token, { didDocument: serviceDocument(signer) })).toBe('valid');
  });

  const write = (operations: unknown, access = 'write') =>
    ({ ...readTasks, access, operations }) as ConnectTypeRequest;

  it.each<[string, Partial<Parameters<typeof createConnectRequest>[0]>]>([
    ['a service that is no DID', { issuer: 'tasks.example' }],
    ['an audience without a service ID', { audience: LAYER }],
    ['a person that is no DID', { subject: 'ana' }],
    ['an http return address', { returnUri: 'http://tasks.example/connected' }],
    ['a return address with a result', { returnUri: `${RETURN}?result=approved` }],
    ['an empty state', { state: '' }],
    ['a long state', { state: 'a'.repeat(513) }],
    ['a long ID', { jti: 'a'.repeat(129) }],
    ['a long lifetime', { lifetime: 601 }],
    ['nothing asked', { types: [] }],
    ['21 entries', { types: entries(21) }],
    ['a long reason', { types: [{ ...readTasks, reason: 'a'.repeat(301) }] }],
    ['a protected type', { types: [{ ...readTasks, type: GRANT }] }],
    ['an unknown field', { types: [{ ...readTasks, items: [] } as ConnectTypeRequest] }],
    ['operations for read', { types: [write(['update'], 'read')] }],
    ['no operations for write', { types: [write(undefined)] }],
    ['delete beside update', { types: [write(['update', 'delete'])] }],
    ['share with suggest', { types: [write(['share'], 'suggest')] }],
    ['a type twice', { types: [readTasks, write(['update'])] }],
    ['an unknown permission', { methods: [{ name: 'inboxSend' as 'inboxRead', reason: 'r' }] }],
    [
      'a token over 8,000 characters',
      { types: entries(20, 'a'.repeat(300)), state: 'a'.repeat(512) },
    ],
  ])('refuses %s', async (_name, options) => {
    await expect(request(keypair, options)).rejects.toThrow(TypeError);
  });

  it('refuses another algorithm', async () => {
    const signer = { jwtAlg: 'RS256', sign: keypair.sign.bind(keypair) };
    const options = { issuer: SERVICE, audience: AUDIENCE, subject: OWNER, returnUri: RETURN };
    await expect(
      createConnectRequest({ ...options, state: 's', types: [readTasks] }, signer),
    ).rejects.toThrow(TypeError);
  });

  it('asks for delete and share of a type in entries of their own', async () => {
    const types = [write(['update']), write(['delete'], 'suggest'), write(['share'])];
    expect(await reason(await request(keypair, { types }))).toBe('valid');
  });
});

/** Entries of different types. */
function entries(count: number, reason = 'r'): ConnectTypeRequest[] {
  return Array.from({ length: count }, (_, index) => ({
    ...readTasks,
    type: `net.sample.type${index}`,
    reason,
  }));
}

describe('checkConnectRequest', () => {
  it('gives the checked request', async () => {
    const methods = [{ name: 'inboxRead' as const, reason: 'To read mail' }];
    const result = await check(await request(keypair, { methods, jti: 'one' }));
    expect(result).toEqual({
      valid: true,
      request: {
        iss: SERVICE,
        sub: OWNER,
        jti: 'one',
        expiresAt: at(300),
        returnUri: RETURN,
        state: 'state-1',
        types: [readTasks],
        methods,
        unknownMethods: [],
      },
    });
  });

  it('reports an unknown permission apart', async () => {
    const methods = [
      { name: 'inboxRead', reason: 'r' },
      { name: 'inboxreadall', reason: 'r' },
    ];
    const result = await check(await changed({ methods }));
    expect(result).toMatchObject({
      request: { methods: [methods[0]], unknownMethods: [methods[1]] },
    });
  });

  it('accepts what is at a limit', async () => {
    const token = await request(keypair, {
      lifetime: 600,
      state: '😀'.repeat(512),
      jti: 'a'.repeat(128),
      types: [{ ...readTasks, reason: '😀'.repeat(300) }],
    });
    expect(await reason(token)).toBe('valid');
    expect(await reason(await request(keypair, { types: entries(20) }))).toBe('valid');
    expect(await reason(await changed({ types: [{ ...readTasks, type: IGNORE }] }))).toBe('valid');
  });

  it('refuses more than 8,000 characters before reading them', async () => {
    expect(CONNECT_LIMITS.token).toBe(8000);
    expect(await reason('a'.repeat(8000))).toBe('malformed');
    expect(await reason('a'.repeat(8001))).toBe('too-long');
  });

  it('refuses what is over a limit', async () => {
    expect(await reason(await changed({ state: 'a'.repeat(513) }))).toBe('claims');
    expect(await reason(await changed({ types: entries(21) }))).toBe('claims');
    const long = [{ ...readTasks, reason: 'a'.repeat(301) }];
    expect(await reason(await changed({ types: long }))).toBe('claims');
    const iat = NOW.getTime() / 1000;
    expect(await reason(await changed({ exp: iat + 601 }))).toBe('lifetime');
    expect(await reason(await changed({ exp: iat }))).toBe('lifetime');
  });

  it('refuses a time that is no whole number before looking at the types', async () => {
    const types = [{ ...readTasks, type: GRANT }];
    expect(await reason(await changed({ iat: 1.5, types }))).toBe('claims');
    expect(await reason(await changed({ types }))).toBe('layer-type');
  });

  it.each(['deletedMarker', 'notice', 'receivedCopy', 'senderDecision', 'senderRule'])(
    'refuses a request for the inbox record %s',
    async (name) => {
      const types = [{ ...readTasks, type: GRANT.replace(/grant$/, name) }];
      expect(await reason(await changed({ types }))).toBe('layer-type');
    },
  );

  it('allows 60 seconds of clock skew for iat and none for exp', async () => {
    const token = await request(keypair);
    expect(await reason(token, { now: at(-60) })).toBe('valid');
    expect(await reason(token, { now: at(-61) })).toBe('not-yet-valid');
    expect(await reason(token, { now: at(299) })).toBe('valid');
    expect(await reason(token, { now: at(300) })).toBe('expired');
    await expect(check(token, { now: new Date('x') })).rejects.toThrow(TypeError);
  });

  it('refuses a token that is not written as it must be', async () => {
    const token = await request(keypair);
    const [header, claims, signature] = token.split('.');
    for (const bad of [
      `${header}.${claims}`,
      `${token}=`,
      `${header}.${claims}=.${signature}`,
      `${part(['no object'])}.${claims}.${signature}`,
      await sign(read(token, 1), { kid: '#atproto' }),
    ]) {
      expect(await reason(bad)).toBe('malformed');
    }
    expect(await reason(await sign(read(token, 1), { typ: 'JWT' }))).toBe('type');
    expect(await reason(await sign(read(token, 1), { alg: 'none' }))).toBe('algorithm');
  });

  it('refuses an issuer without a usable key', async () => {
    const token = await request(keypair);
    const document = serviceDocument(keypair);
    const [method] = document.verificationMethod;
    for (const didDocument of [
      undefined,
      { ...document, id: 'did:web:other.example' },
      { ...document, verificationMethod: [{ ...method, id: `${SERVICE}#other` }] },
      {
        ...document,
        verificationMethod: [{ ...method, type: 'EcdsaSecp256k1VerificationKey2019' }],
      },
      { ...document, verificationMethod: [{ ...method, publicKeyMultibase: 'zzz' }] },
    ]) {
      expect(await reason(token, { didDocument })).toBe('issuer');
    }
  });

  it('refuses a signature of another key or curve', async () => {
    const token = await request(keypair);
    for (const other of [await keys.ES256K(), await keys.ES256()]) {
      expect(await reason(token, { didDocument: serviceDocument(other) })).toBe('signature');
    }
  });

  it.each([
    'https://tasks.example.evil.example/connected',
    'https://sub.tasks.example/connected',
    'https://tasks.example:8443/connected',
    'https://tasks.example./connected',
    'http://tasks.example/connected',
    'https://tasks.example/connected#a',
    'https://user@tasks.example/connected',
    'https://@tasks.example/connected',
    'https://tasks.example\\@evil.example/',
    'https://tasks.example/connected\u0001',
    'https://tasks.example/connected?state=1',
    'https:tasks.example',
  ])('refuses to return to %s, and gives no address', async (returnUri) => {
    expect(await check(await changed({ returnUri }))).toEqual({
      valid: false,
      reason: 'return-address',
    });
  });

  it('compares the port, written or not', async () => {
    expect(await reason(await changed({ returnUri: 'https://TASKS.example:443/x' }))).toBe('valid');
    const didDocument = serviceDocument(keypair, 'https://tasks.example:8443');
    const token = await request(keypair, { returnUri: 'https://tasks.example:8443/x' });
    expect(await reason(token, { didDocument })).toBe('valid');
  });

  it('gives a return address only after signature, audience and address passed', async () => {
    const returnTo = { returnUri: RETURN, state: 'state-1' };
    const token = await request(keypair);
    expect(await check(token, { now: at(300) })).toEqual({
      valid: false,
      reason: 'expired',
      returnTo,
    });
    expect(await check(token, { audience: `${LAYER}#other` })).toEqual({
      valid: false,
      reason: 'audience',
    });
    expect(await check(await changed({ state: '' }))).toEqual({ valid: false, reason: 'claims' });
  });

  it('does not use up the ID of a refused request', async () => {
    const remember = usedIds();
    const token = await request(keypair);
    expect(await reason(token, { remember, owner: 'did:plc:ben' })).toBe('other-person');
    expect(await reason(token, { remember })).toBe('valid');
    expect(await reason(token, { remember })).toBe('replayed');
  });

  it('reads the issuer of a token without checking it', async () => {
    const token = await request(keypair);
    expect(readConnectIssuer(token)).toBe(SERVICE);
    expect(readConnectIssuer('a.b.c')).toBeUndefined();
    expect(readConnectIssuer(await changed({ iss: 'https://evil.example' }))).toBeUndefined();
  });
});

describe('the response', () => {
  const expected = { state: 'a b&c', layer: LAYER };
  const build = (returnUri: string) =>
    buildConnectResponse({ returnUri, ...expected, result: 'approved' });

  it('adds state, iss and result to the query that there is', () => {
    const url = build(`${RETURN}?page=a%20b`);
    expect(url).toBe(
      `${RETURN}?page=a%20b&state=a+b%26c&iss=did%3Aweb%3Alayer.example&result=approved`,
    );
    expect(readConnectResponse(url, expected)).toBe('approved');
    expect(readConnectResponse(build(RETURN), expected)).toBe('approved');
    expect(build(`${RETURN}?`)).toContain('/connected?state=');
  });

  it('is not accepted with a wrong state or layer, or repeated parameters', () => {
    const url = build(RETURN);
    expect(readConnectResponse(url, { ...expected, state: 'other' })).toBeUndefined();
    expect(readConnectResponse(url, { ...expected, layer: SERVICE })).toBeUndefined();
    for (const added of ['state=a+b%26c', `iss=${LAYER}`, 'result=refused']) {
      expect(readConnectResponse(`${url}&${added}`, expected)).toBeUndefined();
    }
    expect(readConnectResponse(url.replace('approved', 'maybe'), expected)).toBeUndefined();
    expect(readConnectResponse('/connected', expected)).toBeUndefined();
  });

  it('is not built for a wrong value', () => {
    expect(() => build('http://tasks.example')).toThrow(TypeError);
    expect(() => build(`${RETURN}?iss=x`)).toThrow(TypeError);
  });
});
