// A mock layer server over the files model, and the client of `@atproto/lex`
// with the generated types: binary data goes up and comes back unchanged.
import { createServer, request as httpRequest, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Client, jsonToLex } from '@atproto/lex';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { checkChangeRequest, type ChangeRequest } from '../src/change-requests.js';
import { checkUploadSize, fileCid, FILE_RESPONSE_HEADERS } from '../src/files.js';
import * as getFile from '../src/generated/org/example/layer/getFile.defs.js';
import * as requestChange from '../src/generated/org/example/layer/requestChange.defs.js';
import * as uploadFile from '../src/generated/org/example/layer/uploadFile.defs.js';
import { Files } from './files-model.js';

const OWNER = 'did:plc:ana';
const APP = 'did:web:app.example';
const TASK = 'org.example.task';
const MAX = 2000;

const files = new Files(new Date('2026-12-26T10:00:00Z'), { maxSize: MAX });
files.grant({
  id: 'app',
  owner: OWNER,
  audience: APP,
  record: {
    $type: 'org.example.layer.grant',
    audience: APP,
    collections: [TASK],
    access: 'write',
    operations: ['create'],
    createdAt: '2026-12-26T10:00:00Z',
  } as never,
  waiting: false,
});

/** The body, or `undefined` as soon as it passes the limit of the server. */
async function readBody(request: IncomingMessage): Promise<Uint8Array | undefined> {
  const declared = Number(request.headers['content-length'] ?? 0);
  if (checkUploadSize({ received: 1, declared, maxSize: files.maxSize }) === 'FileTooLarge') {
    return undefined;
  }
  const chunks: Buffer[] = [];
  let received = 0;
  // Leaving the loop early must not destroy the socket before the answer.
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    received += (chunk as Buffer).length;
    if (received > files.maxSize) return undefined;
    chunks.push(chunk as Buffer);
  }
  return Uint8Array.from(Buffer.concat(chunks));
}

let created = 0;

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '', 'http://localhost');
  const send = (body: object, headers: Record<string, string> = {}) => {
    response.writeHead('error' in body ? 400 : 200, {
      'content-type': 'application/json',
      ...headers,
    });
    response.end(JSON.stringify(body));
  };
  const method = url.pathname.replace('/xrpc/', '');
  const caller = request.headers.authorization?.replace('Bearer ', '') ?? '';
  const owner = url.searchParams.get('owner') ?? '';

  if (method === getFile.$lxm) {
    const { uri, cid } = getFile.$params.fromURLSearchParams(url.searchParams);
    const answer = files.getFile(caller, owner, uri, cid);
    if ('error' in answer) return send(answer);
    response.writeHead(200, answer.headers);
    return response.end(answer.body);
  }
  if (method === uploadFile.$lxm) {
    const body = await readBody(request);
    // Answer first, then close: the rest of the body is never read.
    if (!body) return send({ error: 'FileTooLarge' }, { connection: 'close' });
    const declared = request.headers['content-length'];
    return send(
      await files.uploadFile({
        caller,
        owner,
        contentType: request.headers['content-type'],
        body,
        declared: declared === undefined ? undefined : Number(declared),
      }),
    );
  }
  if (method === requestChange.$lxm) {
    let text = '';
    for await (const chunk of request) text += chunk;
    const input = JSON.parse(text) as ChangeRequest;
    if (checkChangeRequest(jsonToLex(input as never)) !== 'valid') {
      return send({ error: 'InvalidRequest' });
    }
    created += 1;
    const uri = `entity://${owner}/${TASK}/3lab2${created}`;
    const { requestId, record } = input;
    const answer = await files.requestChange({
      caller,
      owner,
      requestId,
      operation: 'create',
      uri,
      record,
    });
    return send('error' in answer ? answer : { ...answer, uri });
  }
  return send({ error: 'MethodNotImplemented' });
});

let client: Client;
let port: number;
beforeAll(async () => {
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  port = (server.address() as AddressInfo).port;
  client = new Client({ service: `http://127.0.0.1:${port}` });
});
afterAll(() => {
  server.closeAllConnections();
  server.close();
});

const headers = { authorization: `Bearer ${APP}` };
const params = { owner: OWNER } as const;

const upload = (body: Uint8Array, encoding: `${string}/${string}`) =>
  client.xrpc(uploadFile.main, { params, body, encoding, headers });

async function attach(requestId: string, file: unknown): Promise<string> {
  const record = { $type: TASK, title: 'Files', file, createdAt: '2026-12-26T10:00:00Z' };
  const { body } = await client.xrpc(requestChange.main, {
    params,
    body: { requestId, operation: 'create', collection: TASK, record: record as never },
    headers,
  });
  return body.uri as string;
}

describe('files over XRPC', () => {
  it.each([
    ['all-bytes', Uint8Array.from({ length: 256 }, (_, i) => i), 'application/octet-stream'],
    ['json', new TextEncoder().encode('{ "a" : 1 }\n'), 'application/json'],
  ] as const)('uploads and reads back %s unchanged', async (name, bytes, type) => {
    const { body } = await upload(bytes, type);
    expect(body.blob).toMatchObject({ mimeType: type, size: bytes.length });
    const cid = (body.blob as { ref: { toString(): string } }).ref.toString();
    expect(cid).toBe(await fileCid(bytes));

    const uri = await attach(name, body.blob);
    const answer = await client.xrpc(getFile.main, {
      params: { owner: OWNER, uri: uri as never, cid: cid as never },
      headers,
    });
    expect(answer.body).toEqual(bytes);
    for (const [header, value] of Object.entries({
      ...FILE_RESPONSE_HEADERS,
      'Content-Type': type,
      'Content-Length': String(bytes.length),
    })) {
      expect(answer.headers.get(header), header).toBe(value);
    }
  });

  it('refuses a body over the limit', async () => {
    const result = await client.xrpcSafe(uploadFile.main, {
      params,
      body: new Uint8Array(MAX + 1),
      encoding: 'application/octet-stream',
      headers,
    });
    expect(result).toMatchObject({ success: false, error: 'FileTooLarge' });
  });

  it('stops reading at the limit, without waiting for the end', async () => {
    const answer = await new Promise<string>((resolve, reject) => {
      const url = `http://127.0.0.1:${port}/xrpc/${uploadFile.$lxm}?owner=${OWNER}`;
      const sent = httpRequest(
        url,
        { method: 'POST', headers: { ...headers, 'content-type': 'text/plain' } },
        (response) => {
          let text = '';
          response.on('data', (chunk) => (text += chunk));
          response.on('end', () => {
            sent.destroy();
            resolve(text);
          });
        },
      );
      sent.on('error', reject);
      // No length is declared and the body never ends.
      sent.write(new Uint8Array(MAX + 1));
    });
    expect(JSON.parse(answer)).toEqual({ error: 'FileTooLarge' });
  });
});
