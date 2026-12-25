import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  getRecord,
  isLoopbackUrl,
  lexiconDid,
  lexiconDnsName,
  resolveAccount,
  xrpc,
} from '../scripts/lib/network.mjs';
import { startNetwork, type Account, type Network } from './network.js';

describe('local network', () => {
  let network: Network;
  let ana: Account;
  let ben: Account;

  beforeAll(async () => {
    network = await startNetwork();
    ana = await network.account('ana');
    ben = await network.account('ben');
  }, 120_000);
  afterAll(() => network?.close());

  const options = () => ({
    resolveTxt: network.resolveTxt,
    plcUrl: network.plcUrl,
    localOnly: true,
  });

  it('writes and reads a record', async () => {
    const session = await xrpc(network.pdsUrl, 'com.atproto.server.createSession', {
      body: { identifier: ana.did, password: ana.password },
    });
    const written = await xrpc(network.pdsUrl, 'com.atproto.repo.createRecord', {
      token: session.accessJwt,
      body: {
        repo: ana.did,
        collection: 'test.sample.note',
        rkey: 'one',
        record: { $type: 'test.sample.note', text: 'a' },
      },
    });
    const at = { repo: ana.did, collection: 'test.sample.note', rkey: 'one' };
    expect(await getRecord(network.pdsUrl, at)).toMatchObject({
      uri: written.uri,
      cid: written.cid,
      value: { text: 'a' },
    });
    expect(await getRecord(network.pdsUrl, { ...at, rkey: 'two' })).toBeUndefined();
  });

  it('resolves an account by handle and by DID', async () => {
    const expected = { did: ana.did, handle: ana.handle, pds: network.pdsUrl };
    expect(await resolveAccount(ana.handle, options())).toEqual(expected);
    expect(await resolveAccount(ana.did, options())).toEqual(expected);
  });

  it('refuses a handle that does not agree with its DID document', async () => {
    network.dns['_atproto.other.test'] = [`did=${ben.did}`];
    await expect(resolveAccount('other.test', options())).rejects.toThrow('does not agree');
  });

  it('names the DNS name of a type and reads one did= value', async () => {
    expect(lexiconDnsName('net.sample.license.copy')).toBe('_lexicon.license.sample.net');
    expect(lexiconDnsName('net.sample.task')).toBe('_lexicon.sample.net');
    const two = async () => ['did=did:plc:a', 'did=did:plc:b'];
    await expect(lexiconDid('net.sample.task', two)).rejects.toThrow('more than one');
    await expect(lexiconDid('net.sample.task', async () => ['x'])).rejects.toThrow('no did=');
  });

  it('tells a local server from another one', () => {
    for (const url of ['http://localhost:2583', 'http://127.0.0.1', 'http://[::1]:1']) {
      expect(isLoopbackUrl(url)).toBe(true);
    }
    for (const url of ['https://pds.example.com', 'http://localhost.example.com', 'x']) {
      expect(isLoopbackUrl(url)).toBe(false);
    }
  });

  it('keeps the password out of errors', async () => {
    const password = 'not-the-password-123';
    const echo: typeof fetch = async () =>
      new Response(JSON.stringify({ error: 'Bad', message: `no ${password}` }), { status: 400 });
    for (const request of [{ fetch: echo }, {}]) {
      const error: unknown = await xrpc(network.pdsUrl, 'com.atproto.server.createSession', {
        body: { identifier: ana.did, password },
        ...request,
      }).catch((thrown: unknown) => thrown);
      expect(String(error)).toContain('createSession');
      expect(String(error)).not.toContain(password);
    }
  });
});
