// The two queries of the service listings, between a mock server and the client
// of @atproto/lex, with the generated types.
import { Client } from '@atproto/lex';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { $type as PROFILE } from '../src/generated/community/lexicon/app/profile.defs.js';
import type * as defs from '../src/generated/org/example/registry/defs.defs.js';
import * as getServices from '../src/generated/org/example/registry/getServices.defs.js';
import * as searchServices from '../src/generated/org/example/registry/searchServices.defs.js';
import { $type as SERVICE } from '../src/generated/org/example/registry/service.defs.js';
import { isServiceResultConsistent } from '../src/registry.js';

const account = 'did:plc:abcdefghijklmnopqrstuvwx';
const uri = (key: string) => `at://${account}/${SERVICE}/${key}` as const;
const cid = 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4';

const shown = (key: string, kind: string): defs.ServiceResult => ({
  uri: uri(key),
  status: 'active',
  active: {
    cid,
    record: {
      $type: SERVICE,
      app: `at://${account}/${PROFILE}/self`,
      kind,
      url: `https://${kind}.example/`,
      createdAt: '2026-12-24T10:00:00Z',
    },
    appCid: cid,
    app: {
      $type: PROFILE,
      name: `Example ${kind}`,
      links: [{ uri: `https://${kind}.example/` }],
      createdAt: '2026-12-24T10:00:00Z',
    },
    host: `${kind}.example`,
    proof: 'handle',
    checkedAt: '2026-12-25T10:00:00Z',
  },
});
/** Newest first. */
const services: defs.ServiceResult[] = [
  shown('newblog', 'blog'),
  shown('mail', 'mail'),
  { uri: uri('hidden'), status: 'hidden', reason: 'spam' },
  shown('oldblog', 'blog'),
];

/** What the server does for each query, by its type name. */
const queries = {
  [searchServices.$lxm]: {
    module: searchServices,
    answer(query: URLSearchParams): searchServices.$OutputBody {
      const { kind, limit, cursor } = searchServices.$params.fromURLSearchParams(query);
      const found = services.filter(
        ({ status, active }) =>
          status === 'active' &&
          (kind === undefined || (active?.record as { kind?: string }).kind === kind),
      );
      const start = Number(cursor ?? 0);
      // The default of `limit` is filled in by the parsing above.
      const end = start + (limit ?? 0);
      return {
        services: found.slice(start, end),
        ...(end < found.length ? { cursor: String(end) } : {}),
      };
    },
  },
  [getServices.$lxm]: {
    module: getServices,
    answer(query: URLSearchParams): getServices.$OutputBody {
      const { uris } = getServices.$params.fromURLSearchParams(query);
      return {
        services: uris.map(
          (address) =>
            services.find((service) => service.uri === address) ?? {
              uri: address,
              status: 'not-found',
            },
        ),
      };
    },
  },
};

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '', 'http://localhost');
  const send = (status: number, body: unknown) => {
    response.writeHead(status, { 'content-type': 'application/json' });
    response.end(JSON.stringify(body));
  };
  const query = queries[url.pathname.replace('/xrpc/', '') as keyof typeof queries];
  if (!query) return send(404, { error: 'MethodNotImplemented' });
  try {
    const body = query.answer(url.searchParams);
    const checked = query.module.$output.schema.safeValidate(body);
    if (!checked.success) return send(500, { error: 'InternalServerError' });
    send(200, body);
  } catch {
    send(400, { error: 'InvalidRequest' });
  }
});

let client: Client;
beforeAll(async () => {
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.address() as AddressInfo;
  client = new Client({ service: `http://127.0.0.1:${port}` });
});
afterAll(() => {
  server.closeAllConnections();
  server.close();
});

const uris = (results: defs.ServiceResult[]) => results.map((result) => result.uri);

describe('searchServices', () => {
  it('completes without a parameter, with active services only', async () => {
    const { body } = await client.xrpc(searchServices.main, { params: {} });
    expect(uris(body.services)).toEqual([uri('newblog'), uri('mail'), uri('oldblog')]);
    expect(body.services.every(isServiceResultConsistent)).toBe(true);
    expect(body.cursor).toBeUndefined();
  });

  it('gives one kind, in pages', async () => {
    const params = { kind: 'blog', limit: 1 };
    const first = await client.xrpc(searchServices.main, { params });
    expect(uris(first.body.services)).toEqual([uri('newblog')]);
    const { cursor } = first.body;
    expect(cursor).toBeDefined();
    const second = await client.xrpc(searchServices.main, { params: { ...params, cursor } });
    expect(uris(second.body.services)).toEqual([uri('oldblog')]);
    expect(second.body.cursor).toBeUndefined();
  });

  it.each([0, 101])('gets an error response for limit %i', async (limit) => {
    const result = await client.xrpcSafe(searchServices.main, { params: { limit } });
    expect(result).toMatchObject({ success: false, error: 'InvalidRequest' });
  });
});

describe('getServices', () => {
  it('gives one result for each address, in order', async () => {
    const asked = [uri('hidden'), uri('unknown'), uri('mail')];
    const { body } = await client.xrpc(getServices.main, { params: { uris: asked } });
    expect(body.services.map((service) => [service.uri, service.status])).toEqual([
      [uri('hidden'), 'hidden'],
      [uri('unknown'), 'not-found'],
      [uri('mail'), 'active'],
    ]);
    expect(body.services.every(isServiceResultConsistent)).toBe(true);
  });

  it('gets an error response for 51 addresses', async () => {
    const asked = Array.from({ length: 51 }, (_, index) => uri(`key${index}`));
    const result = await client.xrpcSafe(getServices.main, { params: { uris: asked } });
    expect(result).toMatchObject({ success: false, error: 'InvalidRequest' });
  });
});
