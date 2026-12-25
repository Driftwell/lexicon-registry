// The three queries of an editor registry, between a mock server and the client
// of @atproto/lex, with the generated types.
import { Client } from '@atproto/lex';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type * as defs from '../src/generated/org/example/registry/defs.defs.js';
import * as getEditors from '../src/generated/org/example/registry/getEditors.defs.js';
import * as listEditorVersions from '../src/generated/org/example/registry/listEditorVersions.defs.js';
import * as searchEditors from '../src/generated/org/example/registry/searchEditors.defs.js';
import { isEditorResultConsistent } from '../src/registry.js';

const uri = (key: string) => `at://did:plc:ana/net.sample.editor/${key}` as const;
const cid = 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4';
const bundleCid = 'bafkreifjjcie6lypi6ny7amxnfftagclbuxndqonfipmb64f2km2devei4';

const active: defs.ActiveEditor = {
  cid,
  publisher: 'did:plc:ana',
  name: 'Plain editor',
  version: '1.0.0',
  collections: ['site.standard.document'],
  bundle: { cid: bundleCid, mimeType: 'application/zip', size: 100 },
  bundleCheck: 'ok',
  firstSeenAt: '2026-12-24T10:00:00Z',
  updatedAt: '2026-12-25T10:00:00Z',
};
const editors: defs.EditorResult[] = [
  { uri: uri('shown'), status: 'active', active },
  { uri: uri('hidden'), status: 'hidden', reason: 'spam' },
];

const version = (text: string, silent: boolean): listEditorVersions.Version => ({
  cid,
  version: text,
  bundleCid,
  bundleSize: 100,
  collections: ['site.standard.document'],
  seenAt: '2026-12-24T10:00:00Z',
  bundleChangedWithoutVersion: silent,
  collectionsChanged: false,
});
/** Newest first. */
const versions = [version('1.0.0', true), version('1.0.0', false)];

class NotAvailable extends Error {}

/** What the server does for each query, by its type name. */
const queries = {
  [searchEditors.$lxm]: {
    module: searchEditors,
    answer(query: URLSearchParams): searchEditors.$OutputBody {
      searchEditors.$params.fromURLSearchParams(query);
      return { editors: editors.filter((editor) => editor.status === 'active') };
    },
  },
  [getEditors.$lxm]: {
    module: getEditors,
    answer(query: URLSearchParams): getEditors.$OutputBody {
      const { uris } = getEditors.$params.fromURLSearchParams(query);
      return {
        editors: uris.map(
          (address) =>
            editors.find((editor) => editor.uri === address) ?? {
              uri: address,
              status: 'not-found',
            },
        ),
      };
    },
  },
  [listEditorVersions.$lxm]: {
    module: listEditorVersions,
    answer(query: URLSearchParams): listEditorVersions.$OutputBody {
      const params = listEditorVersions.$params.fromURLSearchParams(query);
      const editor = editors.find((found) => found.uri === params.uri);
      if (editor?.status !== 'active') throw new NotAvailable();
      const start = Number(params.cursor ?? 0);
      // The default of `limit` is filled in by the parsing above.
      const end = start + (params.limit ?? 0);
      return {
        uri: params.uri,
        versions: versions.slice(start, end),
        ...(end < versions.length ? { cursor: String(end) } : {}),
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
  } catch (error) {
    send(400, { error: error instanceof NotAvailable ? 'EditorNotAvailable' : 'InvalidRequest' });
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

describe('searchEditors', () => {
  it('completes without a parameter, with active editors only', async () => {
    const { body } = await client.xrpc(searchEditors.main, { params: {} });
    expect(body.editors.map((editor) => editor.uri)).toEqual([uri('shown')]);
    expect(body.editors.every(isEditorResultConsistent)).toBe(true);
  });

  it.each([0, 101])('gets an error response for limit %i', async (limit) => {
    const result = await client.xrpcSafe(searchEditors.main, { params: { limit } });
    expect(result).toMatchObject({ success: false, error: 'InvalidRequest' });
  });
});

describe('getEditors', () => {
  it('gives one result for each address, in order', async () => {
    const uris = [uri('hidden'), uri('unknown'), uri('shown')];
    const { body } = await client.xrpc(getEditors.main, { params: { uris } });
    expect(body.editors.map((editor) => [editor.uri, editor.status])).toEqual([
      [uri('hidden'), 'hidden'],
      [uri('unknown'), 'not-found'],
      [uri('shown'), 'active'],
    ]);
    expect(body.editors.every(isEditorResultConsistent)).toBe(true);
  });

  it('gets an error response for 51 addresses', async () => {
    const uris = Array.from({ length: 51 }, (_, index) => uri(`key${index}`));
    const result = await client.xrpcSafe(getEditors.main, { params: { uris } });
    expect(result).toMatchObject({ success: false, error: 'InvalidRequest' });
  });
});

describe('listEditorVersions', () => {
  it('pages through the versions with a cursor', async () => {
    const params = { uri: uri('shown'), limit: 1 };
    const first = await client.xrpc(listEditorVersions.main, { params });
    expect(first.body.versions).toEqual([versions[0]]);
    const { cursor } = first.body;
    expect(cursor).toBeDefined();
    const second = await client.xrpc(listEditorVersions.main, { params: { ...params, cursor } });
    expect(second.body.versions).toEqual([versions[1]]);
    expect(second.body.cursor).toBeUndefined();
  });

  it('answers EditorNotAvailable for a hidden editor', async () => {
    const params = { uri: uri('hidden') };
    const result = await client.xrpcSafe(listEditorVersions.main, { params });
    expect(result).toMatchObject({ success: false, error: 'EditorNotAvailable' });
  });
});
