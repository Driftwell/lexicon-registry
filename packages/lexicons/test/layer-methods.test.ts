// The five layer methods, between a mock server and the client of @atproto/lex,
// with the generated types. A real layer verifies a signed token; here
// "Bearer <DID>" stands for a verified token of that issuer. The server does only
// as much as the calls below need.
import { Client } from '@atproto/lex';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  checkChangeRequest,
  compareRequests,
  readCurrentCid,
  type RequestFacts,
} from '../src/change-requests.js';
import { $type as GRANT } from '../src/generated/org/example/layer/grant.defs.js';
import * as getItem from '../src/generated/org/example/layer/getItem.defs.js';
import * as getRequest from '../src/generated/org/example/layer/getRequest.defs.js';
import * as listGrants from '../src/generated/org/example/layer/listGrants.defs.js';
import * as listShared from '../src/generated/org/example/layer/listShared.defs.js';
import * as requestChange from '../src/generated/org/example/layer/requestChange.defs.js';
import { $type as TASK } from '../src/generated/org/example/task.defs.js';
import { applyPatch, patchAllowedByFields, readPatch, writePatch } from '../src/json-patch.js';
import { grantTerms } from '../src/layer-records.js';
import { recordCid } from '../src/record-cid.js';

const ana = 'did:plc:ana';
const ben = 'did:plc:ben';
const cleo = 'did:plc:cleo';
const item = `entity://${ana}/${TASK}/3lab2c` as const;
const missing = `entity://${ana}/${TASK}/3lab2d` as const;
const created = `entity://${ana}/${TASK}/3lab2e` as const;
const at = '2026-12-23T10:00:00Z';
const record = { $type: TASK, title: 'Book the venue', status: 'open', createdAt: at };
const done = writePatch([{ op: 'replace', path: '/status', value: 'done' }]);

const grant = (audience: string, fields?: string[]) => ({
  uri: `entity://${ana}/${GRANT}/${audience.slice(8)}` as const,
  record: {
    $type: GRANT,
    audience,
    collections: [TASK],
    access: 'write',
    operations: ['create', 'update', 'delete'],
    ...(fields && { fields }),
    createdAt: at,
  },
});
const grants = [grant(ben), grant(cleo, ['/status'])];

interface Stored extends RequestFacts {
  answer: requestChange.$OutputBody;
}

let items = new Map<string, Record<string, unknown>>();
let requests = new Map<string, Stored>();
beforeEach(() => {
  items = new Map([[item, record]]);
  requests = new Map();
});

class Refusal extends Error {
  readonly error: string;
  readonly extra: Record<string, unknown>;
  constructor(error: string, extra: Record<string, unknown> = {}) {
    super(error);
    this.error = error;
    this.extra = extra;
  }
}
const refuse = (error: string, extra?: Record<string, unknown>): never => {
  throw new Refusal(error, extra);
};

const termsFor = (caller: string) => {
  const found = grants.find((entry) => entry.record.audience === caller);
  return found && grantTerms(found.record, ana, new Date('2027-01-01T00:00:00Z'));
};

async function change(caller: string, input: unknown): Promise<requestChange.$OutputBody> {
  const check = checkChangeRequest(input);
  if (check === 'malformed') return refuse('InvalidRequest');
  const request = requestChange.$input.schema.parse(input);
  const { operation, requestId, baseCid, patch } = request;
  const id = `${caller} ${requestId}`;
  const stored = requests.get(id);
  if (stored) {
    const resultCid = operation === 'create' ? await recordCid(request.record) : request.resultCid;
    const repeated = { ...request, resultCid };
    return compareRequests(stored, repeated) === 'same' ? stored.answer : refuse('RequestIdReused');
  }
  const terms = termsFor(caller);
  const uri = request.item ?? created;
  const before = items.get(uri);
  if (!terms || (operation !== 'create' && !before)) return refuse('ItemNotFound');
  if (check === 'layer-type') return refuse('ChangeNotAllowed');
  if (
    (operation !== 'share' && !terms.operations.includes(operation as 'update')) ||
    (patch !== undefined && !patchAllowedByFields(readPatch(patch), terms.fields, before))
  ) {
    return refuse('ChangeNotAllowed');
  }
  if (baseCid !== undefined && (await recordCid(before)) !== baseCid) {
    return refuse('StaleBase', { currentCid: await recordCid(before) });
  }
  let after: Record<string, unknown> | undefined;
  if (operation === 'create') after = request.record as Record<string, unknown>;
  if (operation === 'update') {
    try {
      after = applyPatch(before, readPatch(patch ?? '')) as Record<string, unknown>;
    } catch {
      return refuse('InvalidRequest');
    }
  }
  if (after && (after['$type'] !== TASK || typeof after['title'] !== 'string')) {
    return refuse('InvalidRecord');
  }
  if (after && 'file' in after) return refuse('FileNotFound');
  const resultCid = after && (await recordCid(after));
  if (request.resultCid !== undefined && request.resultCid !== resultCid) {
    return refuse('InvalidRequest');
  }

  // A share waits for the owner: the grant does not list "share".
  const status = operation === 'share' ? 'pending' : 'accepted';
  if (after) items.set(uri, after);
  if (operation === 'delete') items.delete(uri);
  const answer: requestChange.$OutputBody = {
    status,
    uri: uri as `entity:${string}`,
    ...(resultCid !== undefined && { cid: resultCid }),
  };
  requests.set(id, {
    operation,
    item: uri,
    collection: request.collection,
    baseCid,
    resultCid,
    grant: request.grant,
    answer,
  });
  return answer;
}

async function query(method: string, caller: string, search: URLSearchParams): Promise<unknown> {
  if (method === getItem.$lxm) {
    const { uri } = getItem.$params.fromURLSearchParams(search);
    const found = items.get(uri);
    const terms = termsFor(caller);
    if (!found || !terms) return refuse('ItemNotFound');
    return getItem.$output.schema.parse({
      uri,
      cid: await recordCid(found),
      record: found,
      copy: terms.copy,
    });
  }
  if (method === listShared.$lxm) {
    const { cursor } = listShared.$params.fromURLSearchParams(search);
    const shared = {
      $type: `${listShared.$lxm}#sharedItem`,
      uri: item,
      collection: TASK,
      cid: await recordCid(record),
    };
    const changes = [
      { $type: `${listShared.$lxm}#deletedItem`, uri: missing },
      { $type: `${listShared.$lxm}#unsharedItem`, uri: created },
    ];
    return listShared.$output.schema.parse({
      items: cursor === '1' ? changes : [shared],
      cursor: cursor === '1' ? '2' : '1',
      more: false,
      ...(cursor !== undefined && cursor !== '1' && { reset: true }),
    });
  }
  if (method === getRequest.$lxm) {
    const { requestId } = getRequest.$params.fromURLSearchParams(search);
    const stored = requests.get(`${caller} ${requestId}`);
    if (!stored) return refuse('ItemNotFound');
    const { status, uri, cid } = stored.answer;
    return getRequest.$output.schema.parse({
      status,
      uri,
      // A share gives no CID here.
      ...(stored.operation !== 'share' && cid !== undefined && { cid }),
    });
  }
  if (method === listGrants.$lxm) {
    listGrants.$params.fromURLSearchParams(search);
    return listGrants.$output.schema.parse({
      grants: grants
        .filter((entry) => entry.record.audience === caller)
        .map(({ uri, record: found }) => ({
          uri,
          collections: found.collections,
          ...termsFor(caller),
        })),
      permissions: caller === ben ? ['inboxRead'] : [],
    });
  }
  return refuse('MethodNotImplemented');
}

async function readBody(request: IncomingMessage): Promise<unknown> {
  let text = '';
  for await (const chunk of request) text += chunk;
  return JSON.parse(text);
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '', 'http://localhost');
  const send = (status: number, body: unknown) => {
    response.writeHead(status, { 'content-type': 'application/json' });
    response.end(JSON.stringify(body));
  };
  try {
    const method = url.pathname.replace('/xrpc/', '');
    const caller = request.headers.authorization?.replace('Bearer ', '');
    if (!caller) return send(401, { error: 'AuthenticationRequired' });
    // Every method names the owner in the query, procedures too.
    if (url.searchParams.get('owner') !== ana) return refuse('AccountUnavailable');
    if (method === requestChange.$lxm) {
      const answer = await change(caller, await readBody(request));
      return send(200, requestChange.$output.schema.parse(answer));
    }
    return send(200, await query(method, caller, url.searchParams));
  } catch (error) {
    if (error instanceof Refusal) {
      return send(400, { error: error.error, message: error.message, ...error.extra });
    }
    return send(400, { error: 'InvalidRequest' });
  }
});

let client: Client;
beforeAll(async () => {
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  client = new Client({ service: `http://127.0.0.1:${(server.address() as AddressInfo).port}` });
});
afterAll(() => {
  server.closeAllConnections();
  server.close();
});

type Body = requestChange.$InputBody;

const as = (did: string) => ({ headers: { authorization: `Bearer ${did}` } });
const params = { owner: ana } as const;
const stranger = { owner: 'did:plc:dana' } as const;

const send = (body: Body, caller: string = ben, to: requestChange.$Params = params) =>
  client.xrpcSafe(requestChange.main, { params: to, body, ...as(caller) });

const update = async (requestId: string, patch = done): Promise<Body> => ({
  requestId,
  operation: 'update',
  item,
  baseCid: await recordCid(record),
  patch,
});

describe('each method and operation', () => {
  it('reads an item', async () => {
    const { body } = await client.xrpc(getItem.main, {
      params: { owner: ana, uri: item },
      ...as(ben),
    });
    expect(body).toEqual({ uri: item, cid: await recordCid(record), record, copy: 'cached' });
  });

  it('lists shared items and changes, with removals by address only', async () => {
    const first = await client.xrpc(listShared.main, { params, ...as(ben) });
    expect(first.body.items).toEqual([
      expect.objectContaining({ uri: item, collection: TASK, cid: await recordCid(record) }),
    ]);
    const next = await client.xrpc(listShared.main, {
      params: { owner: ana, cursor: first.body.cursor },
      ...as(ben),
    });
    expect(next.body.items).toEqual([
      { $type: `${listShared.$lxm}#deletedItem`, uri: missing },
      { $type: `${listShared.$lxm}#unsharedItem`, uri: created },
    ]);
    const lost = await client.xrpc(listShared.main, {
      params: { owner: ana, cursor: 'old' },
      ...as(ben),
    });
    expect(lost.body.reset).toBe(true);
  });

  it('creates, updates, shares and deletes, and answers repeats', async () => {
    const create: Body = { requestId: 'c', operation: 'create', collection: TASK, record };
    const made = { status: 'accepted', uri: created, cid: await recordCid(record) };
    expect(await send(create)).toMatchObject({ body: made });
    expect(await send(create)).toMatchObject({ body: made });

    const request = await update('u');
    const after = await recordCid({ ...record, status: 'done' });
    const saved = { status: 'accepted', uri: item, cid: after };
    expect(await send(request)).toMatchObject({ body: saved });
    expect(await send(request)).toMatchObject({ body: saved });

    const share: Body = {
      requestId: 's',
      operation: 'share',
      item,
      grant: { audience: cleo, access: 'read' },
    };
    expect(await send(share)).toMatchObject({ body: { status: 'pending', uri: item } });

    const remove: Body = { requestId: 'd', operation: 'delete', item, baseCid: after };
    expect(await send(remove)).toMatchObject({ body: { status: 'accepted', uri: item } });

    const ask = (requestId: string) =>
      client.xrpc(getRequest.main, { params: { owner: ana, requestId }, ...as(ben) });
    expect((await ask('c')).body).toEqual(made);
    expect((await ask('s')).body).toEqual({ status: 'pending', uri: item });
    expect((await ask('d')).body).toEqual({ status: 'accepted', uri: item });
  });

  it('lists only the caller’s own grants', async () => {
    const { body } = await client.xrpc(listGrants.main, { params, ...as(cleo) });
    expect(body.grants).toEqual([
      {
        uri: grant(cleo).uri,
        collections: [TASK],
        access: 'write',
        operations: ['create', 'update', 'delete'],
        copy: 'cached',
        fields: ['/status'],
      },
    ]);
    expect(body.permissions).toEqual([]);
    expect(JSON.stringify(body)).not.toContain(ben);
  });
});

describe('each error', () => {
  const failed = (error: string) => expect.objectContaining({ success: false, error });

  it('of getItem', async () => {
    const read = (owner: typeof ana | typeof stranger.owner, uri: typeof item | typeof missing) =>
      client.xrpcSafe(getItem.main, { params: { owner, uri }, ...as(ben) });
    expect(await read(ana, missing)).toEqual(failed('ItemNotFound'));
    expect(await read(stranger.owner, item)).toEqual(failed('AccountUnavailable'));
  });

  it('of listShared and listGrants', async () => {
    const options = { params: stranger, ...as(ben) };
    expect(await client.xrpcSafe(listShared.main, options)).toEqual(failed('AccountUnavailable'));
    expect(await client.xrpcSafe(listGrants.main, options)).toEqual(failed('AccountUnavailable'));
  });

  it('of getRequest, also for another caller’s ID', async () => {
    await send(await update('mine'));
    const ask = (owner: typeof ana | typeof stranger.owner, caller: string) =>
      client.xrpcSafe(getRequest.main, { params: { owner, requestId: 'mine' }, ...as(caller) });
    expect(await ask(ana, cleo)).toEqual(failed('ItemNotFound'));
    expect(await ask(stranger.owner, ben)).toEqual(failed('AccountUnavailable'));
  });

  it('of requestChange', async () => {
    const request = await update('e');
    const patch = (path: string, value: unknown) => writePatch([{ op: 'add', path, value }]);
    expect(await send({ ...request, item: missing })).toEqual(failed('ItemNotFound'));
    expect(await send(request, 'did:plc:dana')).toEqual(failed('ItemNotFound'));
    expect(await send(await update('e', patch('/title', 'x')), cleo)).toEqual(
      failed('ChangeNotAllowed'),
    );
    expect(await send(await update('e', patch('/title', 1)))).toEqual(failed('InvalidRecord'));
    expect(await send(await update('e', patch('/file', {})))).toEqual(failed('FileNotFound'));
    expect(await send(request, ben, stranger)).toEqual(failed('AccountUnavailable'));

    // None of the refusals above used up the ID.
    expect(await send(request)).toMatchObject({ success: true });
    expect(await send({ ...request, baseCid: await recordCid({ x: 1 }) })).toEqual(
      failed('RequestIdReused'),
    );
  });

  it('gives the current CID with StaleBase, and the ID stays free', async () => {
    const stale = { ...(await update('t')), baseCid: await recordCid({ x: 1 }) };
    const result = await send(stale);
    expect(result).toMatchObject({ success: false, error: 'StaleBase', status: 400 });
    const current = readCurrentCid(result);
    expect(current).toBe(await recordCid(record));
    expect(await send({ ...stale, baseCid: current as string })).toMatchObject({ success: true });
  });

  it('InvalidRequest for a request of the wrong form or a patch that does not apply', async () => {
    const request = await update('i');
    expect(await send({ ...request, record })).toEqual(failed('InvalidRequest'));
    expect(await send({ ...request, patch: '{}' })).toEqual(failed('InvalidRequest'));
    const none = writePatch([{ op: 'remove', path: '/none' }]);
    expect(await send({ ...request, patch: none })).toEqual(failed('InvalidRequest'));
  });
});
