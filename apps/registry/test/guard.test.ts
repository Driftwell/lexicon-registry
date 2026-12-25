import { describe, expect, it } from 'vitest';
import { cachedSource, limitedRequest, USER_AGENT } from '../src/guard.ts';
import { Unavailable, type NetworkSource } from '../src/source.ts';
import { fakeServer, sendJson } from './helpers.ts';

const server = await fakeServer((request, _body, response) => {
  switch (request.url) {
    case '/silent':
      return;
    case '/stalls':
      response.writeHead(200);
      response.write('{');
      return;
    case '/redirect':
      response.writeHead(302, { location: '/ok' });
      response.end();
      return;
    case '/large':
      response.end('x'.repeat(2000));
      return;
    case '/broken':
      response.destroy();
      return;
    default:
      sendJson(response, 200, { ok: true });
  }
});

const request = limitedRequest({ timeoutMs: 300, maxBytes: 1000 });

describe('requests to the source', () => {
  it('sends a generic client name', async () => {
    expect(await request(`${server.url}/ok`)).toEqual({ status: 200, body: '{"ok":true}' });
    expect(server.requests.at(-1)?.userAgent).toBe(USER_AGENT);
  });

  it.each(['silent', 'stalls', 'large', 'broken'])('gives up on /%s', async (path) => {
    await expect(request(`${server.url}/${path}`)).rejects.toThrow(Unavailable);
  });

  it('does not follow a redirect', async () => {
    const before = server.requests.length;
    expect((await request(`${server.url}/redirect`)).status).toBe(302);
    expect(server.requests.length).toBe(before + 1);
  });

  it('caps the calls in a minute', async () => {
    let time = 0;
    const capped = limitedRequest({
      timeoutMs: 1000,
      maxBytes: 1000,
      callsPerMinute: 2,
      now: () => time,
    });
    await capped(`${server.url}/ok`);
    await capped(`${server.url}/ok`);
    await expect(capped(`${server.url}/ok`)).rejects.toThrow('too many calls');
    time = 60_001;
    await expect(capped(`${server.url}/ok`)).resolves.toBeDefined();
  });
});

describe('the cache', () => {
  const counted = () => {
    const calls: string[] = [];
    let fail = false;
    const source: NetworkSource = {
      search: async (query) => {
        calls.push(query);
        if (fail) throw new Unavailable('down');
        return [];
      },
      resolve: async () => null,
    };
    return { calls, source, failing: (value: boolean) => (fail = value) };
  };

  it('asks once for a repeated search, until the entry expires', async () => {
    let time = 0;
    const { calls, source } = counted();
    const cached = cachedSource(source, { now: () => time });
    await Promise.all([cached.search('a'), cached.search('a')]);
    await cached.search('a');
    expect(calls).toEqual(['a']);
    time = 60_000;
    await cached.search('a');
    expect(calls).toEqual(['a', 'a']);
  });

  it('keeps a bounded number of entries', async () => {
    const { calls, source } = counted();
    const cached = cachedSource(source, { entries: 2 });
    for (const query of ['a', 'b', 'c', 'c', 'a']) await cached.search(query);
    expect(calls).toEqual(['a', 'b', 'c', 'a']);
  });

  it('does not keep a failure', async () => {
    const { calls, source, failing } = counted();
    const cached = cachedSource(source);
    failing(true);
    await expect(cached.search('a')).rejects.toThrow(Unavailable);
    failing(false);
    await expect(cached.search('a')).resolves.toEqual([]);
    expect(calls).toEqual(['a', 'a']);
  });
});
