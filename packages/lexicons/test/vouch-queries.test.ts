// The two vouch queries, between a mock server and the client of @atproto/lex,
// with the generated types. A real service verifies a signed token; here
// "Bearer <DID>" stands for a verified token of that issuer.
import { Client } from '@atproto/lex';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import * as getCounts from '../src/generated/org/example/vouch/getCounts.defs.js';
import * as getPaths from '../src/generated/org/example/vouch/getPaths.defs.js';

const ana = 'did:plc:ana';
const ben = 'did:plc:ben';
const dana = 'did:plc:dana';
const cid = 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4';

const path: getPaths.Path = {
  steps: [
    {
      vouch: { uri: `at://${ana}/net.sample.vouch/3lab2c`, cid },
      acceptance: { uri: `at://${ben}/net.sample.accept/3lab2c`, cid },
    },
  ],
};

/** Whether the index is complete. */
let ready = true;

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '', 'http://localhost');
  const send = (status: number, body: unknown, headers: Record<string, string> = {}) => {
    response.writeHead(status, { 'content-type': 'application/json', ...headers });
    response.end(JSON.stringify(body));
  };
  const unavailable = () =>
    send(503, { error: 'TemporarilyUnavailable' }, { 'retry-after': '120' });
  const method = url.pathname.replace('/xrpc/', '');
  try {
    if (method === getPaths.$lxm) {
      const { viewer, account } = getPaths.$params.fromURLSearchParams(url.searchParams);
      // The caller is checked before anything else about the data.
      if (request.headers.authorization !== `Bearer ${viewer}`) {
        return send(403, { error: 'Forbidden' });
      }
      if (!ready) return unavailable();
      const body: getPaths.$OutputBody = {
        paths: viewer === ana && account === ben ? [path] : [],
      };
      return send(200, getPaths.$output.schema.parse(body));
    }
    if (method === getCounts.$lxm) {
      const { accounts } = getCounts.$params.fromURLSearchParams(url.searchParams);
      if (!ready) return unavailable();
      const body: getCounts.$OutputBody = {
        counts: accounts.map((account) => ({ account, count: account === ben ? 1 : 0 })),
      };
      return send(200, getCounts.$output.schema.parse(body));
    }
    return send(404, { error: 'MethodNotImplemented' });
  } catch {
    return send(400, { error: 'InvalidRequest' });
  }
});

let service: string;
let client: Client;
beforeAll(async () => {
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  service = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  client = new Client({ service });
});
afterAll(() => {
  server.closeAllConnections();
  server.close();
});
beforeEach(() => {
  ready = true;
});

const as = (did: string) => ({ headers: { authorization: `Bearer ${did}` } });

/** What an app shows: the count, or that it cannot be loaded. Never 0 for an error. */
async function countOf(account: typeof ben | typeof dana): Promise<number | 'cannot be loaded'> {
  const result = await client.xrpcSafe(getCounts.main, { params: { accounts: [account] } });
  if (!result.success) return 'cannot be loaded';
  return result.body.counts[0]?.count ?? 'cannot be loaded';
}

describe('getCounts', () => {
  it('gives one count for each account, in order, without authentication', async () => {
    const { body } = await client.xrpc(getCounts.main, { params: { accounts: [dana, ben] } });
    expect(body.counts).toEqual([
      { account: dana, count: 0 },
      { account: ben, count: 1 },
    ]);
  });

  it('tells an index that is being built from a count of 0', async () => {
    expect(await countOf(dana)).toBe(0);
    ready = false;
    expect(await countOf(dana)).toBe('cannot be loaded');
    const result = await client.xrpcSafe(getCounts.main, { params: { accounts: [dana] } });
    expect(result).toMatchObject({
      success: false,
      error: 'TemporarilyUnavailable',
      status: 503,
    });
    const response = await fetch(`${service}/xrpc/${getCounts.$lxm}?accounts=${dana}`);
    expect(response.headers.get('retry-after')).toBe('120');
  });

  it('refuses 51 accounts', async () => {
    const accounts = Array.from({ length: 51 }, (_, index) => `did:plc:a${index}` as const);
    const result = await client.xrpcSafe(getCounts.main, { params: { accounts } });
    expect(result).toMatchObject({ success: false, error: 'InvalidRequest' });
  });
});

describe('getPaths', () => {
  const ask = (account: typeof ben | typeof dana, options?: ReturnType<typeof as>) =>
    client.xrpcSafe(getPaths.main, { params: { viewer: ana, account }, ...options });

  it('gives the viewer the paths', async () => {
    expect(await ask(ben, as(ana))).toMatchObject({ success: true, body: { paths: [path] } });
  });

  it('tells an index that is being built from no paths', async () => {
    expect(await ask(dana, as(ana))).toMatchObject({ success: true, body: { paths: [] } });
    ready = false;
    expect(await ask(dana, as(ana))).toMatchObject({
      success: false,
      error: 'TemporarilyUnavailable',
      status: 503,
    });
  });

  it.each([true, false])('forbids everyone else, with the index ready: %s', async (state) => {
    ready = state;
    for (const options of [as(ben), undefined]) {
      expect(await ask(ben, options)).toMatchObject({
        success: false,
        error: 'Forbidden',
        status: 403,
      });
    }
  });
});
