// The search page, the network pages and the API with a local server as source.
import { describe, expect, it } from 'vitest';
import { startFakeSource, sample } from '../scripts/fake-source.mjs';
import {
  app,
  contentWithPublishedType,
  fakeServer,
  HOSTILE,
  ourType,
  searchHandler,
  sendJson,
} from './helpers.ts';
import { loadSettings } from '../src/settings.ts';

const on = (url: string, env: Record<string, string> = {}) =>
  app({ NETWORK_SEARCH: 'on', NETWORK_SOURCE_URL: url, NETWORK_TIMEOUT_MS: '500', ...env });

const statement = ourType('license.statement');

const own = { nsid: 'com.one.post', summary: HOSTILE };
const copy = { nsid: 'com.one.post', did: 'did:plc:copy234', summary: 'A copy.' };
const mixed = await fakeServer(
  searchHandler([own, { nsid: statement }], [copy, own, { nsid: statement }]),
);

const failing = await fakeServer((_request, _body, response) => sendJson(response, 500, {}));
const silent = await fakeServer(() => {});
const unreadable = await fakeServer((_request, _body, response) =>
  sendJson(response, 200, { result: { content: [{ type: 'text', text: 'Hello' }] } }),
);
const recorded = await startFakeSource();
// A source that answers gets the default time, so that a busy machine is no failure.
const onRecorded = () => on(recorded.url, { NETWORK_TIMEOUT_MS: '3000' });

const search = async (site: ReturnType<typeof app>, q = 'license') => {
  const response = await site.request(`/api/search?q=${encodeURIComponent(q)}`);
  return { status: response.status, body: await response.json() };
};
const lookup = async (site: ReturnType<typeof app>, nsid: string) => {
  const response = await site.request(`/xrpc/com.atproto.lexicon.resolveLexicon?nsid=${nsid}`);
  return { status: response.status, body: await response.json() };
};
const page = async (site: ReturnType<typeof app>, path: string) => {
  const response = await site.request(path);
  return { status: response.status, text: await response.text() };
};

describe('network search off', () => {
  it('sends no request', async () => {
    const site = app({ NETWORK_SOURCE_URL: mixed.url });
    const before = mixed.requests.length;
    expect((await search(site)).body.network).toBe('off');
    await page(site, '/search?q=license');
    expect((await page(site, '/lexicons/com.one.post')).status).toBe(404);
    expect(await lookup(site, 'com.one.post')).toEqual({
      status: 404,
      body: { error: 'NotFound', message: 'Lexicon not found' },
    });
    expect(mixed.requests.length).toBe(before);
  });
});

describe('network search on', () => {
  it('lists ours first, once, and marks the publisher', async () => {
    const { body } = await search(on(mixed.url), 'license');
    expect(body.network).toBe('ok');
    const rows = body.results.map((r: Record<string, unknown>) => [
      r.nsid,
      r.origin,
      r.publishedByAuthority,
    ]);
    expect(rows).toEqual([
      [statement, 'ours', false],
      [ourType('license.copy'), 'ours', false],
      ['com.one.post', 'network', false],
      ['com.one.post', 'network', true],
    ]);
    expect(body.results[2].links).toEqual({
      page: null,
      source: 'https://lexicon.garden/lexicon/did:plc:copy234/com.one.post',
    });
    expect(body.results[3].links.page).toBe('/lexicons/com.one.post');
  });

  it('shows HTML from the network as text, and says where the query goes', async () => {
    const { text } = await page(on(mixed.url), '/search?q=license');
    expect(text).toContain('&lt;script&gt;');
    expect(text).not.toContain('<script>');
    expect(text).not.toContain('<img');
    expect(text).toContain('sent to Lexicon Garden');
  });

  it('asks the source once for a repeated search', async () => {
    const site = on(mixed.url);
    const before = mixed.requests.length;
    await search(site, 'repeated');
    await search(site, 'repeated');
    expect(mixed.requests.length).toBe(before + 2);
  });

  it('skips the network for one character', async () => {
    const before = mixed.requests.length;
    expect((await search(on(mixed.url), 'a')).body.network).toBe('skipped');
    expect(mixed.requests.length).toBe(before);
  });

  it.each([
    ['failing', failing.url, {}],
    ['silent', silent.url, {}],
    ['unreadable', unreadable.url, {}],
    ['refusing the connection', 'http://127.0.0.1:1', {}],
    ['too large', mixed.url, { NETWORK_MAX_BYTES: '10' }],
  ])('still finds ours when the source is %s', async (_case, url, env) => {
    const site = on(url, env);
    const { status, body } = await search(site);
    expect(status).toBe(200);
    expect(body.network).toBe('unavailable');
    expect(body.results[0].nsid).toBe(statement);
    const { text } = await page(site, '/search?q=license');
    expect(text).toContain(statement);
    expect(text).toContain('Network results are missing');
    expect((await lookup(site, statement)).status).toBe(200);
    expect(await lookup(site, 'com.one.post')).toMatchObject({
      status: 502,
      body: { error: 'UpstreamFailure' },
    });
    expect((await page(site, '/lexicons/com.one.post')).status).toBe(502);
  });

  it('gives a network type a page, with its HTML as text', async () => {
    const found = sample('resolve-found').body;
    const site = onRecorded();
    const { status, text } = await page(site, `/lexicons/${found.schema.id}`);
    expect(status).toBe(200);
    expect(text).toContain(found.cid);
    expect(text).toContain('aiTraining');
    expect((await page(site, '/lexicons/test.invalid.nothing')).status).toBe(404);

    const hostile = await fakeServer((_request, _body, response) =>
      sendJson(response, 200, {
        uri: found.uri,
        cid: found.cid,
        schema: {
          lexicon: 1,
          id: found.schema.id,
          defs: {
            main: { type: HOSTILE, description: HOSTILE },
            [HOSTILE]: { type: 'object', properties: { [HOSTILE]: null, a: 1 } },
            odd: { type: 'record', record: 'no' },
            query: { type: 'query', output: { schema: { type: 'ref', ref: HOSTILE } } },
          },
        },
      }),
    );
    const shown = await page(on(hostile.url), `/lexicons/${found.schema.id}`);
    expect(shown.status).toBe(200);
    expect(shown.text).toContain('&lt;script&gt;');
    expect(shown.text).not.toContain('<script>');
    expect(shown.text).not.toContain('<img');
  });
});

describe('a hostile network schema', () => {
  const found = sample('resolve-found').body;
  const nsid: string = found.schema.id;

  // The answer is written as text: these values are too deep for JSON.stringify.
  const answering = (main: string) => {
    const body = `{"uri":"${found.uri}","cid":"${found.cid}","schema":{"lexicon":1,"id":"${nsid}","defs":{"main":${main}}}}`;
    expect(body.length).toBeLessThan(loadSettings({}).networkMaxBytes);
    return fakeServer((_request, _body, response) => {
      response.writeHead(200, { 'content-type': 'application/json' });
      response.end(body);
    });
  };
  const nested = (depth: number, inside = '') =>
    `${'['.repeat(depth)}${inside}${']'.repeat(depth)}`;

  it.each([
    ['100,000 nested arrays', nested(100_000)],
    ['a wide array inside 3,000 nested ones', nested(3_000, Array(100_000).fill(1).join())],
  ])('is refused quickly with %s', async (_case, value) => {
    const source = await answering(`{"type":"token","x":${value}}`);
    const site = on(source.url);
    const started = performance.now();
    expect((await page(site, `/lexicons/${nsid}`)).status).toBe(502);
    expect(await lookup(site, nsid)).toMatchObject({
      status: 502,
      body: { error: 'UpstreamFailure' },
    });
    expect(performance.now() - started).toBeLessThan(2_000);
    expect((await search(site)).body.results[0].nsid).toBe(statement);
  });

  it.each(['accept', 'enum', 'knownValues'])(
    'gets a page that shows only the simple values of %s',
    async (list) => {
      const values = '[{"toString":1,"valueOf":1},["inner"],null,"plain",7,true]';
      const source = await answering(`{"type":"string","${list}":${values}}`);
      const { status, text } = await page(on(source.url), `/lexicons/${nsid}`);
      expect(status).toBe(200);
      expect(text).toContain(`${list}: plain, 7, true`);
    },
  );
});

describe('the API', () => {
  it('returns the query, results and state', async () => {
    const { body } = await search(app());
    expect(body.query).toBe('license');
    expect(body.results[0]).toEqual({
      nsid: statement,
      kind: 'record',
      description: expect.stringContaining('How others may reuse'),
      origin: 'ours',
      publishedByAuthority: false,
      links: {
        page: `/lexicons/${statement}`,
        source: expect.stringContaining('/license/statement.json'),
      },
    });
  });

  it.each(['/api/search', '/api/search?q=', `/api/search?q=${'a'.repeat(257)}`])(
    'refuses %s',
    async (path) => {
      const response = await app().request(path);
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ error: 'InvalidRequest' });
    },
  );

  it.each(['', 'nonsense', '../x', 'a.b'])('refuses the type name "%s"', async (nsid) => {
    expect(await lookup(app(), nsid)).toMatchObject({
      status: 400,
      body: { error: 'InvalidRequest' },
    });
  });

  it('returns an unpublished type of ours without uri and cid', async () => {
    const { status, body } = await lookup(app(), statement);
    expect(status).toBe(200);
    expect(Object.keys(body)).toEqual(['schema']);
    expect(body.schema.id).toBe(statement);
  });

  it('returns a published type of ours from our own data', async () => {
    const added = contentWithPublishedType();
    const site = on(failing.url, { CONTENT_ROOT: added.folder });
    expect(await lookup(site, added.nsid)).toEqual({
      status: 200,
      body: { ...added.published, schema: added.schema },
    });
  });

  it('returns a network type, or 404 when there is none', async () => {
    const found = sample('resolve-found').body;
    const site = onRecorded();
    expect(await lookup(site, found.schema.id)).toEqual({ status: 200, body: found });
    expect(await lookup(site, 'test.invalid.nothing')).toMatchObject({
      status: 404,
      body: { error: 'NotFound' },
    });
  });

  it('answers JSON for an unknown method', async () => {
    const response = await app().request('/xrpc/com.atproto.lexicon.other');
    expect(await response.json()).toMatchObject({ error: 'NotFound' });
  });
});
