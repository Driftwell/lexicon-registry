import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { loadSettings } from '../src/settings.ts';
import { fakeServer, root, searchHandler } from './helpers.ts';

const from = (address: string) => ({ incoming: { socket: { remoteAddress: address } } });

describe('the rate limit', () => {
  const limited = (env: Record<string, string> = {}, now?: () => number) => {
    const app = createApp(loadSettings({ RATE_LIMIT_PER_MINUTE: '2', ...env }), { now });
    return async (address: string, forwarded?: string, path = '/api/search?q=license') =>
      app.request(
        path,
        forwarded ? { headers: { 'x-forwarded-for': forwarded } } : {},
        from(address),
      );
  };

  it('answers 429 with the time to wait, serves others, and ends with the window', async () => {
    let time = 0;
    const request = limited({}, () => time);
    await request('10.0.0.1');
    await request('10.0.0.1');
    time = 15_000;
    const refused = await request('10.0.0.1');
    expect(refused.status).toBe(429);
    expect(refused.headers.get('retry-after')).toBe('45');
    expect(await refused.json()).toMatchObject({ error: 'RateLimitExceeded' });
    expect((await request('10.0.0.1', undefined, '/')).status).toBe(429);
    expect((await request('10.0.0.2')).status).toBe(200);
    time = 60_000;
    expect((await request('10.0.0.1')).status).toBe(200);
  });

  it('ignores X-Forwarded-For unless TRUST_PROXY is on', async () => {
    const request = limited();
    await request('10.0.0.1', '1.1.1.1');
    await request('10.0.0.1', '2.2.2.2');
    expect((await request('10.0.0.1', '3.3.3.3')).status).toBe(429);
  });

  it('takes the last X-Forwarded-For entry when TRUST_PROXY is on', async () => {
    const request = limited({ TRUST_PROXY: 'on' });
    await request('10.0.0.1', 'spoofed, 1.1.1.1');
    await request('10.0.0.1', 'other, 1.1.1.1');
    expect((await request('10.0.0.1', '1.1.1.1')).status).toBe(429);
    expect((await request('10.0.0.1', '2.2.2.2')).status).toBe(200);
  });
});

describe('the running server', () => {
  it('writes no search text or address, and sets no cookie', { timeout: 30_000 }, async () => {
    const source = await fakeServer(searchHandler([{ nsid: 'com.one.post' }]));
    const server = spawn(process.execPath, [join(root, 'apps/registry/src/server.ts')], {
      env: {
        PATH: process.env.PATH,
        PORT: '0',
        NETWORK_SEARCH: 'on',
        NETWORK_SOURCE_URL: source.url,
        TRUST_PROXY: 'on',
        RATE_LIMIT_PER_MINUTE: '2',
      },
    });
    let output = '';
    server.stderr.on('data', (chunk) => (output += chunk));
    try {
      const url = await new Promise<string>((done, fail) => {
        server.on('exit', () => fail(new Error(`the server stopped: ${output}`)));
        server.stdout.on('data', (chunk) => {
          output += chunk;
          const found = /http:\/\/127\.0\.0\.1:\d+/.exec(output);
          if (found) done(found[0]);
        });
      });
      const headers = { 'x-forwarded-for': '203.0.113.77' };
      for (const status of [200, 200, 429]) {
        const response = await fetch(`${url}/search?q=secretwords`, { headers });
        expect(response.status).toBe(status);
        expect(response.headers.get('set-cookie')).toBeNull();
        await response.text();
      }
      expect(source.requests.length).toBeGreaterThan(0);
    } finally {
      server.removeAllListeners('exit');
      server.kill();
      await new Promise((done) => server.on('close', done));
    }
    expect(output).not.toContain('secretwords');
    expect(output).not.toContain('203.0.113.77');
  });

  it('does not start with an invalid setting, and names it', async () => {
    const server = spawn(process.execPath, [join(root, 'apps/registry/src/server.ts')], {
      env: { PATH: process.env.PATH, NETWORK_SEARCH: 'maybe' },
    });
    let output = '';
    server.stderr.on('data', (chunk) => (output += chunk));
    const code = await new Promise((done) => server.on('close', done));
    expect(code).toBe(1);
    expect(output).toContain('NETWORK_SEARCH');
  });
});
