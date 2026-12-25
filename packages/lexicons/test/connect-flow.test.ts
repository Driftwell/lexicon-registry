// A mock service and a mock layer that use only the functions of the package.
import { verifySignature, type Keypair } from '@atproto/crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  buildConnectResponse,
  checkConnectRequest,
  connectUrl,
  findConnectPage,
  readConnectIssuer,
  readConnectResponse,
  type ConnectRequest,
  type ConnectResult,
  type ConnectTypeRequest,
  type OwnerPermission,
} from '../src/connect.js';
import { $type as DECLARATION } from '../src/generated/org/example/layer/declaration.defs.js';
import { $type as GRANT } from '../src/generated/org/example/layer/grant.defs.js';
import { $type as TASK } from '../src/generated/org/example/task.defs.js';
import { checkGrant } from '../src/layer-records.js';
import {
  at,
  AUDIENCE,
  keys,
  LAYER,
  NOW,
  OWNER,
  readTasks,
  request,
  SERVICE,
  serviceDocument,
  usedIds,
} from './connect-helpers.js';

const NOTE = 'net.sample.note';

interface Choice {
  types?: (entry: ConnectTypeRequest) => boolean;
  methods?: OwnerPermission[];
}

/** The parts of a layer server that the format touches. */
function mockLayer(resolve: (did: string) => unknown) {
  const remember = usedIds();
  const grants: Record<string, unknown>[] = [];
  const permissions = new Set<string>();
  /** Services whose access came from an import and is not confirmed. */
  const waiting = new Set<string>();

  return {
    waiting,
    /** The page `/connect`, for the signed-in owner. */
    async open(url: string, now = NOW) {
      const token = new URL(url).searchParams.get('request') ?? '';
      const issuer = readConnectIssuer(token);
      return checkConnectRequest({
        token,
        didDocument: issuer === undefined ? undefined : resolve(issuer),
        audience: AUDIENCE,
        owner: OWNER,
        now,
        remember,
      });
    },
    /** What the owner chose. Nothing chosen refuses the request. */
    decide(checked: ConnectRequest, choice: Choice): string {
      const types = checked.types.filter(choice.types ?? (() => false));
      const methods = checked.methods.filter(({ name }) => choice.methods?.includes(name));
      for (const { type, access, operations, copy } of types) {
        const grant = {
          $type: GRANT,
          audience: checked.iss,
          collections: [type],
          access,
          ...(operations ? { operations } : {}),
          copy,
          createdAt: NOW.toISOString(),
        };
        expect(checkGrant(grant, OWNER)).toBe('valid');
        grants.push(grant);
      }
      for (const { name } of methods) permissions.add(`${checked.iss} ${name}`);
      const result: ConnectResult = types.length + methods.length > 0 ? 'approved' : 'refused';
      return buildConnectResponse({ ...checked, layer: LAYER, result });
    },
    listGrants(caller: string) {
      if (waiting.has(caller)) return { grants: [], permissions: [] };
      return {
        grants: grants.filter((grant) => grant['audience'] === caller),
        permissions: [...permissions]
          .filter((key) => key.startsWith(`${caller} `))
          .map((key) => key.slice(caller.length + 1)),
      };
    },
    disconnect(service: string) {
      for (let index = grants.length - 1; index >= 0; index -= 1) {
        if (grants[index]?.['audience'] === service) grants.splice(index, 1);
      }
      for (const key of permissions) {
        if (key.startsWith(`${service} `)) permissions.delete(key);
      }
    },
  };
}

/** How the API of a layer checks a service authentication token. */
async function acceptsApiToken(token: string, key: string, lxm: string): Promise<boolean> {
  const [header = '', claims = '', signature = ''] = token.split('.');
  const read = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString());
  if (read(header).typ === 'connect-request+jwt' || read(claims).lxm !== lxm) return false;
  return verifySignature(
    key,
    Buffer.from(`${header}.${claims}`),
    Buffer.from(signature, 'base64url'),
  );
}

let keypair: Keypair;
beforeAll(async () => {
  keypair = await keys.ES256K();
});

/** A layer, and a service that sends the person there. */
function setup() {
  const layer = mockLayer(() => serviceDocument(keypair));
  const page = findConnectPage({
    declaration: {
      $type: DECLARATION,
      service: AUDIENCE,
      keys: [{ key: keypair.did(), validFrom: '2026-12-23T10:00:00Z' }],
      createdAt: '2026-12-23T10:00:00Z',
    },
    didDocument: {
      id: LAYER,
      service: [{ id: '#entity_layer', serviceEndpoint: 'https://layer.example' }],
    },
  });
  if (page.result !== 'page') throw new Error(page.result);

  let sent = 0;
  const send = async (options: Parameters<typeof request>[1] = {}) => {
    sent += 1;
    const state = `state-${sent}`;
    const token = await request(keypair, { audience: page.audience, state, ...options });
    return { url: connectUrl(page, token), expected: { state, layer: page.did } };
  };

  /** One visit of the person: send, decide, return. */
  const connect = async (options: Parameters<typeof request>[1], choice: Choice) => {
    const { url, expected } = await send(options);
    const checked = await layer.open(url);
    if (!checked.valid) throw new Error(checked.reason);
    return readConnectResponse(layer.decide(checked.request, choice), expected);
  };

  return { layer, send, connect };
}

const all = () => true;
const writeTasks: ConnectTypeRequest = { ...readTasks, access: 'write', operations: ['update'] };
const deleteTasks: ConnectTypeRequest = { ...writeTasks, operations: ['delete'] };

describe('connecting a service', () => {
  it('approves all of a request', async () => {
    const { layer, connect } = setup();
    expect(await connect({ types: [writeTasks, deleteTasks] }, { types: all })).toBe('approved');
    expect(layer.listGrants(SERVICE).grants).toMatchObject([
      { collections: [TASK], access: 'write', operations: ['update'] },
      { collections: [TASK], access: 'write', operations: ['delete'] },
    ]);
  });

  it('narrows a request to what the owner chose', async () => {
    const { layer, connect } = setup();
    const types = [writeTasks, deleteTasks];
    const choice = { types: (entry: ConnectTypeRequest) => entry.operations?.[0] === 'update' };
    expect(await connect({ types }, choice)).toBe('approved');
    expect(layer.listGrants(SERVICE).grants).toMatchObject([{ operations: ['update'] }]);
  });

  it('gives inboxRead without inboxDelete', async () => {
    const { layer, connect } = setup();
    const methods = [
      { name: 'inboxRead' as const, reason: 'To read mail' },
      { name: 'inboxDelete' as const, reason: 'To delete mail' },
    ];
    expect(await connect({ types: [], methods }, { methods: ['inboxRead'] })).toBe('approved');
    expect(layer.listGrants(SERVICE)).toEqual({ grants: [], permissions: ['inboxRead'] });
  });

  it('refuses', async () => {
    const { layer, connect } = setup();
    expect(await connect({}, {})).toBe('refused');
    expect(layer.listGrants(SERVICE)).toEqual({ grants: [], permissions: [] });
  });

  it('returns no more than refused for an expired request', async () => {
    const { layer, send } = setup();
    const { url, expected } = await send();
    const checked = await layer.open(url, at(600));
    expect(checked).toMatchObject({ valid: false, reason: 'expired' });
    if (checked.valid || !checked.returnTo) throw new Error('a return address is expected');
    const response = buildConnectResponse({ ...checked.returnTo, layer: LAYER, result: 'refused' });
    expect(readConnectResponse(response, expected)).toBe('refused');
    expect(layer.listGrants(SERVICE).grants).toEqual([]);
  });

  it('adds one more type, and starts again after a disconnect', async () => {
    const { layer, connect } = setup();
    await connect({}, { types: all });
    await connect({ types: [{ ...readTasks, type: NOTE }] }, { types: all });
    expect(layer.listGrants(SERVICE).grants).toMatchObject([
      { collections: [TASK] },
      { collections: [NOTE] },
    ]);
    layer.disconnect(SERVICE);
    expect(layer.listGrants(SERVICE)).toEqual({ grants: [], permissions: [] });
    expect(await connect({}, { types: all })).toBe('approved');
  });

  it('shows nothing while imported access waits, and takes a new request', async () => {
    const { layer, connect } = setup();
    await connect({}, { types: all });
    layer.waiting.add(SERVICE);
    expect(layer.listGrants(SERVICE)).toEqual({ grants: [], permissions: [] });
    expect(await connect({}, { types: all })).toBe('approved');
  });
});

describe('a connect request and an API token', () => {
  it('are never taken for each other', async () => {
    const { layer, send } = setup();
    const lxm = 'net.sample.listGrants';
    const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const signed = `${part({ typ: 'JWT', alg: keypair.jwtAlg })}.${part({ iss: SERVICE, aud: AUDIENCE, lxm })}`;
    const signature = await keypair.sign(Buffer.from(signed));
    const apiToken = `${signed}.${Buffer.from(signature).toString('base64url')}`;
    expect(await acceptsApiToken(apiToken, keypair.did(), lxm)).toBe(true);

    const { url } = await send();
    const connectRequest = new URL(url).searchParams.get('request') ?? '';
    expect(await acceptsApiToken(connectRequest, keypair.did(), lxm)).toBe(false);
    expect(await layer.open(`https://layer.example/connect?request=${apiToken}`)).toEqual({
      valid: false,
      reason: 'type',
    });
  });
});
